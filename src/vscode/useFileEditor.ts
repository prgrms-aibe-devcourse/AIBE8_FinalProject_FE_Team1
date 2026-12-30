import { useEffect } from 'react'
import { findJobCategory } from '../domains/job/jobFiles'
import { findPolicyDocument } from '../domains/policy/policyDocuments'
import { REALTIME_NEWS_VARIABLE_NAME } from '../domains/news/toNewsFileContent'
import {
  SUBSCRIBED_NEWS_VARIABLE_NAME,
  toSubscribedNewsFile,
} from '../domains/news/subscribedNewsFile'
import { TECH_BLOG_VARIABLE_NAME } from '../domains/blog/techBlogFile'
import {
  GEEKNEWS_VARIABLE_NAME,
  HACKER_NEWS_TOP_VARIABLE_NAME,
  TECH_FEED_SUBSCRIBED_VARIABLE_NAME,
  toTechFeedSubscribedFile,
} from '../domains/techfeed/techFeedFiles'
import type { KeywordBlock, KeywordSpot } from '../shared/keywordBlocksFile'
import {
  toKeywordLines,
  toMissingCustomWordsText,
  toSubscribedLineNumbers,
} from '../shared/keywordLines'
import type { KeywordSubscription } from '../shared/useKeywordSubscription'
import { toNewsCodeStyle } from '../shared/newsCodeStyles'
import { toNewsFileContentByPath } from './newsFileContent'
import { getFileType } from './fileTypes'
import { toKeywordModelPath } from './editorModels'
import type {
  EditorAppend,
  EditorBreakpoints,
  EditorHotspots,
  EditorLineError,
} from './NewsEditor'
import { useKeywordPopover } from './useKeywordPopover'
import type { WorkbenchState } from './useWorkbench'

// 뉴스 파일 하나에 에디터 모델(파일 내용)을 두 개 둔다: 위장 코드는 탭 경로 그대로,
// 뉴스 배열은 이 표시를 앞에 붙인 경로. 경로가 다르면 Monaco가 스크롤 위치도 따로 기억한다
const NEWS_MODEL_PREFIX = 'news-reveal://'

// 파일 탭 하나를 에디터에 어떻게 보일지 정하는 훅: 내용, 읽기 전용 여부, 구독 점, 기사 창.
// 뉴스 파일(카테고리 파일·구독한 키워드 기사 파일·기술 블로그 파일·테크 피드 파일)은 평소엔 고칠 수 있는 위장 코드를, Alt+X를 누르는 동안엔 기사를 읽기 전용으로 연다.
// 약관 탭은 약관 글을, 프로젝트 파일(package.json 등)은 가짜 코드를 읽기 전용으로 연다. 탐색기에서 만든 파일은 빈 파일로 열어 입력할 수 있다
export function useFileEditor(workbench: WorkbenchState, path: string) {
  const {
    news,
    techBlog,
    techFeed,
    keywordFile,
    newsFileSources,
    disguiseEdits,
    dirtyFiles,
    isNewsRevealed,
    searchReveal,
    workspaceLayout: layout,
  } = workbench
  const { subscribedNews, techFeedSubscription } = newsFileSources
  // 채용공고 파일(jobs/dev/backend.md …)이면 그 직무, 아니면 undefined. 채용공고는 에디터 대신 미리보기 화면으로 바로 보인다 (#229)
  const jobCategory = findJobCategory(layout.jobsFolderPath, path)
  const newsCategory = layout.findNewsCategory(
    newsFileSources.newsCategories,
    path,
  )
  const techBlogCompany = layout.findTechBlogCompany(
    newsFileSources.techBlogCompanies,
    path,
  )
  const isSubscribedNewsFile = path === layout.subscribedNewsFilePath
  const isGeekNewsFile = path === layout.geekNewsFilePath
  const isHackerNewsFile = path === layout.hackerNewsFilePath
  // 키워드 파일(#177)인지. 위장 없이 처음부터 키워드 목록이 보이고, 단어를 직접 쓰거나 줄 옆을 눌러 구독한다
  const isKeywordFile = path === layout.keywordFilePath
  // 테크 피드 subscription 폴더의 키워드 파일(위장 없이 늘 보임, 줄 옆 점으로 구독)과 구독한 글 파일(위장 + Z)
  const isTechFeedKeywordsFile = path === layout.techFeedKeywordsFilePath
  const isTechFeedSubscribedFile = path === layout.techFeedSubscribedFilePath
  // 키워드 파일이면 그 파일의 구독 상태(뉴스 또는 테크 피드), 아니면 undefined
  const toKeywordSubscription = (): KeywordSubscription | undefined => {
    if (isKeywordFile) {
      return keywordFile
    }
    return isTechFeedKeywordsFile ? workbench.techFeedSubscription : undefined
  }
  const keywordSubscription = toKeywordSubscription()
  // 기본 키워드 목록과 카테고리 이름을 받기 전에는 읽기 전용으로 둔다.
  // 먼저 고칠 수 있게 하면 나중에 온 목록이 쓰던 글을 덮어쓰거나 파일에서 빠진다
  const isKeywordFileEditable =
    keywordSubscription !== undefined &&
    keywordSubscription.keywordGroups.length > 0 &&
    newsFileSources.newsCategories.length > 0
  // 위장 코드 + Alt+X로 보는 파일인지: 뉴스 카테고리 파일, 구독한 키워드 기사 파일, 기술 블로그 파일, 테크 피드 파일
  const isNewsFile =
    newsCategory !== undefined ||
    isSubscribedNewsFile ||
    techBlogCompany !== undefined ||
    isGeekNewsFile ||
    isHackerNewsFile ||
    isTechFeedSubscribedFile
  // 뉴스 파일이고 Alt+X를 누르고 있을 때만 뉴스 배열을 보여준다. 그 밖에는 위장 코드(또는 일반 파일 내용)
  const isShowingNews = isNewsFile && isNewsRevealed
  // 긴 요약(content) 줄을 에디터 폭에 맞춰 접어서 보여 줄 파일인지: 뉴스 카테고리 파일, 구독한 키워드 기사 파일, 기술 블로그 회사 파일.
  // 키워드 파일은 줄이 짧고 줄마다 브레이크포인트가 있어 켜지 않는다
  const isWrappedFile =
    newsCategory !== undefined ||
    isSubscribedNewsFile ||
    techBlogCompany !== undefined
  // 구독한 글 파일의 변수 이름에 마우스를 올리면 뜨는 창 (그 키워드의 글 전체)
  const keywordPopover = useKeywordPopover()
  // 구독한 글 파일이면 키워드 블록 글과 "마우스를 올릴 자리". 아니면 undefined
  const techFeedSubscribedFile = isTechFeedSubscribedFile
    ? toTechFeedSubscribedFile(
        techFeedSubscription.subscribedBlocks,
        toNewsCodeStyle(path),
      )
    : undefined
  // 창은 Alt+X를 누르고 있는 동안(글을 보여 주는 동안)에만 뜬다 (보스 키).
  // Alt+X를 누른 채 변수 이름에 마우스를 올려야 열리고, 보다가 키를 떼면 바로 닫힌다
  const isPopoverVisible =
    keywordPopover.popover !== undefined &&
    isShowingNews &&
    isTechFeedSubscribedFile
  // [React] useEffect + [isShowingNews, path]: Alt+X를 떼거나(위장 코드로 돌아가면) 다른 파일로 가면 창을 닫는다.
  // 숨기기만 하면 Alt+X를 다시 눌렀을 때 그 창이 그대로 다시 뜨므로, 창과 열기 예약(0.3초 타이머)을 모두 지운다
  const closeKeywordPopover = keywordPopover.close
  useEffect(() => {
    if (!isShowingNews) {
      closeKeywordPopover()
    }
  }, [isShowingNews, path, closeKeywordPopover])
  // 구독한 기사 파일의 변수 이름에 마우스를 올리면 뜨는 창 (그 키워드의 기사 전체).
  // 테크 피드 창과 상태를 따로 둔다. 하나를 같이 쓰면 탭을 바꿔도 FileEditor가 그대로 남아 있어서
  // 한 파일의 창이 다른 파일에 남을 수 있고, 두 파일의 키워드 id는 같은 키워드 목록에서 와서 겹칠 수 있다
  const subscribedNewsPopover = useKeywordPopover()
  // 구독한 기사 파일이면 키워드 블록 기사와 "마우스를 올릴 자리". 아니면 undefined
  const subscribedNewsFile = isSubscribedNewsFile
    ? toSubscribedNewsFile(subscribedNews, toNewsCodeStyle(path))
    : undefined
  // 창은 구독한 기사 파일에서 기사를 보여 주는 동안(Alt+X)에만 보인다
  const isSubscribedNewsPopoverVisible =
    subscribedNewsPopover.popover !== undefined &&
    isShowingNews &&
    isSubscribedNewsFile
  // [React] useEffect + [isShowingNews, path]: 기사 보기를 켜고 끄거나 다른 파일로 갈 때마다 구독한 기사 창을 닫는다.
  // 창과 열기 예약(0.3초 타이머)을 모두 지워서, 다시 기사 보기를 켜거나 이 파일로 돌아와도 앞의 창이 다시 뜨지 않는다
  const closeSubscribedNewsPopover = subscribedNewsPopover.close
  useEffect(() => {
    closeSubscribedNewsPopover()
  }, [isShowingNews, path, closeSubscribedNewsPopover])
  // 에디터에 넘길 모델 경로. 뉴스를 보여줄 때와 키워드 파일을 고칠 수 있을 때만 다른 경로로 바꾼다
  const toModelPath = () => {
    if (isKeywordFileEditable) {
      return toKeywordModelPath(path, keywordSubscription.signOutCount)
    }
    return isShowingNews ? NEWS_MODEL_PREFIX + path : path
  }
  // 이용약관·개인정보처리방침 탭이면 그 문서, 아니면 undefined
  const policyDocument = findPolicyDocument(path)
  // package.json, src/App.tsx 같은 가짜 프로젝트 파일이면 그 파일, 아니면 undefined
  const projectFile = layout.findProjectFile(path)
  // 약관 탭 id('policy://이용약관.md')는 폴더 경로가 아니므로 파일 이름만 보여준다
  const pathSegments = policyDocument
    ? [policyDocument.fileName]
    : path.split('/')
  const fileName = pathSegments[pathSegments.length - 1]

  // 에디터에 처음 넣을 글: 뉴스 파일이면 (Alt+X를 누르는 중엔) 기사 배열 / (평소엔) 위장 코드,
  // 약관 탭이면 약관 글, 프로젝트 파일이면 가짜 코드, 아니면 빈 파일
  const toFileContent = () => {
    if (isNewsFile && !isShowingNews) {
      // 사용자가 고친 위장 코드가 있으면 그것을, 없으면 원래 위장 코드를 보여 준다.
      // 원래 위장 코드 모양은 폴더 구조 테마와 카테고리마다 다르다 (React 컴포넌트, Spring 서비스 …)
      return disguiseEdits.editedCodeByPath[path] ?? layout.toDisguiseCode(path)
    }
    const editedKeywordText = keywordSubscription?.editedTextByPath[path]
    if (editedKeywordText !== undefined) {
      return editedKeywordText
    }
    // 뉴스 배열은 터미널 cat과 같은 함수로 만든다 (newsFileContent.ts)
    const newsContent = toNewsFileContentByPath(path, newsFileSources, layout)
    if (newsContent !== undefined) {
      return newsContent
    }
    if (policyDocument) {
      return policyDocument.content
    }
    return projectFile?.content ?? ''
  }

  // 뉴스를 보여줄 때 경로 표시줄 끝에 붙일 배열 이름 (파일 안 첫 번째 배열)
  const toVariableName = () => {
    // 구독한 기사 파일은 첫 키워드 블록의 변수 이름 (비로그인이거나 블록이 없으면 'subscribedNews')
    if (isSubscribedNewsFile) {
      return (
        (subscribedNews.status === 'loaded'
          ? subscribedNews.blocks[0]?.word
          : undefined) ?? SUBSCRIBED_NEWS_VARIABLE_NAME
      )
    }
    if (techBlogCompany) {
      return TECH_BLOG_VARIABLE_NAME
    }
    if (isGeekNewsFile) {
      return GEEKNEWS_VARIABLE_NAME
    }
    if (isHackerNewsFile) {
      return HACKER_NEWS_TOP_VARIABLE_NAME
    }
    // 구독한 글 파일은 첫 키워드 블록의 변수 이름 (블록이 없으면 '구독한_글')
    if (isTechFeedSubscribedFile) {
      return (
        techFeedSubscription.subscribedBlocks[0]?.word ??
        TECH_FEED_SUBSCRIBED_VARIABLE_NAME
      )
    }
    return REALTIME_NEWS_VARIABLE_NAME
  }

  // 구독한 글 파일에서 마우스를 올리거나 누를 자리: 블록마다 변수 이름과 "더 보기" 줄.
  // 글을 보여 주는 동안(Z)에만 넘긴다. 위장 코드에는 자리가 없다
  const toHotspots = (): EditorHotspots | undefined => {
    if (techFeedSubscribedFile === undefined || !isShowingNews) {
      return undefined
    }
    return toKeywordHotspots(
      techFeedSubscribedFile.keywordSpots,
      techFeedSubscription.subscribedBlocks,
      keywordPopover,
    )
  }

  // 구독한 기사 파일에서 마우스를 올리거나 누를 자리: 블록마다 변수 이름과 "더 보기" 줄.
  // 기사를 보여 주는 동안(Alt+X)에만 넘긴다. 위장 코드에는 자리가 없다
  const toSubscribedNewsHotspots = (): EditorHotspots | undefined => {
    if (
      subscribedNewsFile === undefined ||
      subscribedNews.status === 'signedOut' ||
      !isShowingNews
    ) {
      return undefined
    }
    return toKeywordHotspots(
      subscribedNewsFile.keywordSpots,
      subscribedNews.blocks,
      subscribedNewsPopover,
    )
  }

  // 끝까지 스크롤하면 다음 20개를 불러올 함수. HN과 구독한 기사 파일은 더 불러올 글이 없어 undefined
  const toLoadMore = () => {
    if (newsCategory) {
      return () => void news.loadMore(newsCategory.category)
    }
    if (techBlogCompany) {
      return () => void techBlog.loadMore(techBlogCompany.sourceId)
    }
    if (isGeekNewsFile) {
      return techFeed.loadMoreGeekNews
    }
    return undefined
  }

  const content = toFileContent()
  const keywordEditor =
    keywordSubscription && toKeywordEditor(path, content, keywordSubscription)

  // 글이 바뀔 때 부를 함수. 위장 코드와 키워드 파일은 "저장 안 됨"(●)으로 보지 않고 고친 글을 메모리에만 둔다
  const toContentChangeHandler = () => {
    if (keywordEditor) {
      return (_modelPath: string, text: string) =>
        keywordEditor.changeText(text)
    }
    return isNewsFile ? disguiseEdits.updateCode : undefined
  }
  const changeContent = toContentChangeHandler()

  return {
    // 채용공고 파일이면 그 직무. 에디터 대신 채용공고 화면을 그린다
    jobCategory,
    fileName,
    pathSegments,
    isShowingNews,
    variableName: toVariableName(),
    // 구독 점이 있는 파일인지 (뉴스 키워드 파일, 테크 피드 키워드 파일)
    hasBreakpoints: isKeywordFile || isTechFeedKeywordsFile,
    // NewsEditor에 그대로 넘길 값
    editor: {
      path: toModelPath(),
      languageId: getFileType(fileName).languageId,
      content,
      // 뉴스 파일은 위장 코드를 보여 줄 때만 입력할 수 있다 (뉴스를 보여 주는 동안은 읽기 전용)
      isReadOnly:
        isShowingNews ||
        (keywordSubscription !== undefined && !isKeywordFileEditable) ||
        policyDocument !== undefined ||
        projectFile !== undefined,
      // Command Palette 검색 결과는 뉴스 모델 기준이라 경로를 뉴스 모델 경로로 바꿔 넘긴다.
      // 위장 중이면 경로가 달라 그대로 기다렸다가, Alt+X를 누르는 순간 그 줄로 이동한다
      searchReveal: searchReveal && {
        ...searchReveal,
        path: NEWS_MODEL_PREFIX + searchReveal.path,
      },
      onCursorChange: workbench.setCursorPosition,
      onContentChange: changeContent ?? dirtyFiles.changeContent,
      onSave: changeContent ?? dirtyFiles.saveFile,
      // 뉴스를 보여주는 중일 때만 끝까지 스크롤하면 다음 20개를 불러온다 (위장 코드에서는 안 부른다)
      onScrollToEnd: isShowingNews ? toLoadMore() : undefined,
      // 파일 내용은 한 줄 그대로 두고 화면에서만 접는다. 줄 번호, 검색, 터미널 grep은 한 줄 단위 그대로다
      wordWrap: isWrappedFile,
      // 키워드 파일에서만 줄 번호 옆 점(브레이크포인트)을 찍고 누를 수 있다. 다른 파일은 undefined라 지금과 같다
      breakpoints: keywordEditor?.breakpoints,
      // 서버가 쓸 수 없다고 답한 단어의 줄에 빨간 밑줄과 이유를 보여 준다 (키워드 파일만)
      lineErrors: keywordEditor?.lineErrors,
      // 내 구독 목록을 받으면 글에 없는 "내가 추가한 단어"를 맨 아래에 한 번 덧붙인다 (키워드 파일만)
      pendingAppend: keywordEditor?.pendingAppend,
      // 구독한 글 파일과 구독한 기사 파일에서만 변수 이름과 "더 보기" 줄에 마우스를 올리거나 누를 수 있다 (창은 파일마다 따로)
      hotspots: toHotspots() ?? toSubscribedNewsHotspots(),
    },
    // 지금 떠 있어야 하는 기사 창. 창이 닫혀 있거나 글을 보여 주는 중이 아니면 undefined
    techFeedPopover: isPopoverVisible ? keywordPopover : undefined,
    subscribedNewsPopover: isSubscribedNewsPopoverVisible
      ? subscribedNewsPopover
      : undefined,
  }
}

// useFileEditor가 돌려주는 값 전체의 타입. 에디터를 그리는 컴포넌트가 props로 받을 때 쓴다
export type FileEditorState = ReturnType<typeof useFileEditor>

// 키워드 블록 파일의 마우스 자리를 에디터에 넘길 모양으로 바꾼다.
// 자리에 들어오면 0.3초 뒤, 누르면 바로 그 키워드 창을 열고, 나가면 잠시 뒤 닫는다 (useKeywordPopover).
// 자리 id는 spots 안의 위치이고, 창 제목 줄의 전체 수는 그 키워드 블록의 totalCount다
function toKeywordHotspots<Article>(
  spots: KeywordSpot[],
  blocks: KeywordBlock<Article>[],
  popover: ReturnType<typeof useKeywordPopover>,
): EditorHotspots {
  const toTarget = (id: string) => {
    const spot = spots[Number(id)]
    const block = blocks.find((item) => item.keywordId === spot.keywordId)
    return {
      keywordId: spot.keywordId,
      word: spot.word,
      totalCount: block?.totalCount ?? 0,
    }
  }
  return {
    spots: spots.map((spot, index) => ({ ...spot, id: String(index) })),
    onEnter: (id, anchor) => popover.hoverStart(toTarget(id), anchor),
    onLeave: popover.scheduleClose,
    onClick: (id, anchor) => popover.clickOpen(toTarget(id), anchor),
  }
}

// 키워드 파일에서만 에디터에 넘길 값: 점, 밑줄, 덧붙일 단어, 글이 바뀔 때 부를 함수 (#349).
// 줄 번호를 따로 기억하지 않고 지금 글(text)을 줄마다 읽어 정한다. 그래서 위에 줄을 넣거나 지워도 점이 맞는 단어에 남는다
function toKeywordEditor(
  path: string,
  text: string,
  subscription: KeywordSubscription,
) {
  const style = toNewsCodeStyle(path)
  const keywordLines = toKeywordLines(text, style)
  const breakpoints: EditorBreakpoints = {
    lines: toSubscribedLineNumbers(
      keywordLines,
      subscription.keywordIdByWord,
      subscription.subscribedKeywordIds,
    ),
    targetLines: keywordLines.map((line) => line.lineNumber),
    onToggle: (lineNumber) => {
      const keywordLine = keywordLines.find(
        (line) => line.lineNumber === lineNumber,
      )
      if (keywordLine) {
        void subscription.toggleSubscription(keywordLine.word)
      }
    },
  }
  const lineErrors: EditorLineError[] = keywordLines.flatMap(
    ({ lineNumber, word }) =>
      subscription.rejectedWords
        .filter((rejected) => rejected.word === word)
        .map(({ message }) => ({ lineNumber, message })),
  )
  const pendingAppend: EditorAppend | undefined = subscription.needsAppend(path)
    ? {
        toText: (currentText) =>
          toMissingCustomWordsText(
            currentText,
            subscription.customWords,
            subscription.keywordIdByWord,
            style,
          ),
        onAppended: (newText) => subscription.finishAppend(path, newText),
      }
    : undefined
  return {
    breakpoints,
    lineErrors,
    pendingAppend,
    changeText: (newText: string) => subscription.changeText(path, newText),
  }
}
