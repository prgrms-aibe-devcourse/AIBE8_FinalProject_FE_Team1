import { useEffect, useState, type ReactNode, type Ref } from 'react'
import { findJobCategory } from '../domains/job/jobFiles'
import {
  EMPTY_JOB_FILTER,
  type JobFilter,
} from '../domains/job/jobPostingFilter'
import type { NewsCategory } from '../domains/news/useNewsCategories'
import { findPolicyDocument } from '../domains/policy/policyDocuments'
import {
  REALTIME_NEWS_VARIABLE_NAME,
  toArticleFields,
} from '../domains/news/toNewsFileContent'
import {
  NEWS_DATA_ATTRIBUTION,
  SUBSCRIBED_NEWS_ARTICLE_TYPE_NAME,
  SUBSCRIBED_NEWS_VARIABLE_NAME,
  toSubscribedNewsFile,
  type SubscribedNews,
} from '../domains/news/subscribedNewsFile'
import {
  TECH_BLOG_VARIABLE_NAME,
  type TechBlogCompany,
} from '../domains/blog/techBlogFile'
import {
  GEEKNEWS_VARIABLE_NAME,
  HACKER_NEWS_TOP_VARIABLE_NAME,
  TECH_FEED_ARTICLE_TYPE_NAME,
  TECH_FEED_SUBSCRIBED_VARIABLE_NAME,
  toKeywordPopoverFields,
  toTechFeedKeywordsFile,
  toTechFeedSubscribedFile,
  type GeekNews,
} from '../domains/techfeed/techFeedFiles'
import {
  getTechFeedKeywordArticles,
  type HackerNewsItems,
} from '../api/techFeed'
import { getSubscribedKeywordNews, type KeywordGroup } from '../api/news'
import type { KeywordBlock, KeywordSpot } from '../shared/keywordBlocksFile'
import { toKeywordFile } from '../domains/news/keywordFile'
import { toNewsCodeStyle } from '../shared/newsCodeStyles'
import {
  toNewsFileContentByPath,
  type TechFeedSubscriptionSources,
} from './newsFileContent'
import type { KeywordLine } from '../domains/news/keywordFile'
import { FileIcon } from './FileIcon'
import { getFileType } from './fileTypes'
import {
  NewsEditor,
  type EditorHandle,
  type CursorPosition,
  type EditorBreakpoints,
  type EditorHotspots,
  type SearchReveal,
} from './NewsEditor'
import { JobPostingView } from './JobPostingView'
import { KeywordArticlesPopover } from './KeywordArticlesPopover'
import { useKeywordPopover } from './useKeywordPopover'
import type { AgentTab } from './SecondarySideBar'
import { EditorTabs } from './EditorTabs'
import type { ColorTheme } from './colorThemes'
import { isFileTab, toWebTab, toWebTabId } from './useEditorTabs'
import type { GamePage } from '../domains/game/games'
import { WebPageView } from './WebPageView'
import { useShortcutFormatter } from './usePlatform'
import { WelcomePage } from './WelcomePage'
import { findWelcomeGuide } from './welcomeGuide'
import { useWorkspaceLayout } from './workspaceLayout'
import styles from './EditorArea.module.css'

type EditorAreaProps = {
  newsCategories: NewsCategory[]
  openTabIds: string[]
  activeTabId: string | undefined
  onOpenFile: (path: string) => void
  onSelectTab: (tabId: string) => void
  onCloseTab: (tabId: string) => void
  // 탭 줄의 점 세 개 메뉴 → Close Others / Close All
  onCloseOtherTabs: () => void
  onCloseAllTabs: () => void
  // 터미널을 크게 볼 때 true. 쓰던 글이 남게 지우지 않고 숨긴다
  isHidden: boolean
  dirtyPaths: Set<string>
  searchReveal: SearchReveal | undefined
  // 메뉴가 에디터에 일을 시키는 손잡이를 넣을 곳
  editorHandleRef: Ref<EditorHandle | undefined>
  onCursorChange: (position: CursorPosition) => void
  onContentChange: (path: string, content: string) => void
  onSave: (path: string, content: string) => void
  onRun: () => void
  onOpenAgent: (tab: AgentTab) => void
  // Alt+X를 누르고 있어서 뉴스 파일의 위장 코드 대신 뉴스를 보여줄 때 true
  isNewsRevealed: boolean
  // 파일 경로별로 고친 위장 코드 (useDisguiseEdits.ts). 고친 적 없는 파일은 원래 위장 코드를 보여 준다
  editedDisguiseCodeByPath: Record<string, string>
  // 위장 코드를 보여 주는 에디터에서 내용이 바뀌면 부른다
  onDisguiseCodeChange: (path: string, code: string) => void
  // 뉴스를 끝까지 스크롤하면 그 카테고리의 다음 20개를 불러온다
  onLoadMoreNews: (category: string) => void
  // 구독한 키워드 기사 파일(subscribed.tsx)에 보여줄 키워드 블록. 비로그인이면 status가 signedOut
  subscribedNews: SubscribedNews
  // 키워드 파일(subscription/keywords, #177)에 보일 카테고리별 키워드
  keywordGroups: KeywordGroup[]
  // 내가 구독한 키워드 id. 이 키워드 줄에 점(브레이크포인트)이 찍힌다. 비로그인이면 비어 있다
  subscribedKeywordIds: Set<number>
  // 키워드 줄 옆 점 자리를 누르면 그 키워드를 구독하거나 해제한다 (useKeywordFile)
  onToggleKeywordSubscription: (keywordId: number) => void
  // 기술 블로그 회사 파일(toss.tsx 등)에 보여줄 회사와 글
  techBlogCompanies: TechBlogCompany[]
  // 회사 파일을 끝까지 스크롤하면 그 회사의 다음 20개를 불러온다
  onLoadMoreTechBlog: (sourceId: number) => void
  // 테크 피드 파일(geeknews.ts·hackernews.ts)에 보여줄 글
  geekNews: GeekNews
  hackerNews: HackerNewsItems
  // GeekNews를 끝까지 스크롤하면 다음 20개를 불러온다 (HN은 개수가 정해져 있어 더 불러오지 않는다)
  onLoadMoreGeekNews: () => void
  // 테크 피드 구독 폴더(키워드 파일·구독한 글 파일)에 보여줄 것
  techFeedSubscription: TechFeedSubscriptionSources
  // 테크 피드 키워드 줄 옆 점 자리를 누르면 그 키워드를 구독하거나 해제한다 (useTechFeedSubscription)
  onToggleTechFeedSubscription: (keywordId: number) => void
  // 설정 모달의 Font Size·Color Theme. 에디터 글자 크기와 색에 쓴다
  fontSize: number
  colorTheme: ColorTheme
  // 작은 창으로 떠 있는 화면 (#143). 창이 없으면 undefined
  windowContent: GamePage | undefined
  // 웹 페이지 탭의 창 모드 버튼을 누르면 그 화면을 작은 창으로 띄운다
  onOpenWindow: (page: GamePage) => void
  // 자유게시판 탭에 그릴 화면 (#278)
  community: ReactNode
}

export function EditorArea({
  newsCategories,
  openTabIds,
  activeTabId,
  onOpenFile,
  onSelectTab,
  onCloseTab,
  onCloseOtherTabs,
  onCloseAllTabs,
  isHidden,
  dirtyPaths,
  searchReveal,
  editorHandleRef,
  onCursorChange,
  onContentChange,
  onSave,
  onRun,
  onOpenAgent,
  isNewsRevealed,
  editedDisguiseCodeByPath,
  onDisguiseCodeChange,
  onLoadMoreNews,
  subscribedNews,
  keywordGroups,
  subscribedKeywordIds,
  onToggleKeywordSubscription,
  techBlogCompanies,
  onLoadMoreTechBlog,
  geekNews,
  hackerNews,
  onLoadMoreGeekNews,
  techFeedSubscription,
  onToggleTechFeedSubscription,
  fontSize,
  colorTheme,
  windowContent,
  onOpenWindow,
  community,
}: EditorAreaProps) {
  // 채용공고 필터 (#229). 여기서 들고 있어서 다른 채용공고 파일(다른 직무)로 가도 고른 칩이 남는다
  const [jobFilter, setJobFilter] = useState<JobFilter>(EMPTY_JOB_FILTER)
  // 보고 있는 탭이 웹 페이지 탭이면 { kind: 'web', page }, 아니면 undefined
  const webTab = toWebTab(activeTabId)
  // 보고 있는 탭이 도움말 탭이면 그 도움말(개발자용 또는 비개발자용), 아니면 undefined
  const welcomeGuide = findWelcomeGuide(activeTabId)
  return (
    <section className={styles.editorArea} hidden={isHidden}>
      <EditorTabs
        openTabIds={openTabIds}
        activeTabId={activeTabId}
        dirtyPaths={dirtyPaths}
        onSelectTab={onSelectTab}
        onCloseTab={onCloseTab}
        onCloseOtherTabs={onCloseOtherTabs}
        onCloseAllTabs={onCloseAllTabs}
        onRun={onRun}
        onOpenAgent={onOpenAgent}
      />
      {/* [React] welcomeGuide가 있을 때만(도움말 탭) 도움말을 그린다.
          key가 바뀌면 React가 화면을 새로 만들어서, 다른 도움말로 옮기면 스크롤이 맨 위에서 시작한다 */}
      {welcomeGuide && (
        <WelcomePage
          key={activeTabId}
          guide={welcomeGuide}
          onOpenFile={onOpenFile}
        />
      )}
      {/* 다른 탭을 보는 동안에도 지우지 않고 숨긴다(hidden). 급히 탭을 바꿔도 쓰던 글이 남고, 탭을 닫으면 사라진다 */}
      {openTabIds.includes(toWebTabId('community')) && (
        <div className={styles.community} hidden={webTab?.page !== 'community'}>
          {community}
        </div>
      )}
      {/* [React] webTab이 있을 때만(웹 페이지 탭) 게임 화면을 그린다 */}
      {webTab && webTab.page !== 'community' && (
        <WebPageView
          page={webTab.page}
          isInWindow={windowContent === webTab.page}
          onOpenWindow={onOpenWindow}
        />
      )}
      {isFileTab(activeTabId) && (
        <FileEditor
          newsCategories={newsCategories}
          path={activeTabId}
          isNewsRevealed={isNewsRevealed}
          editedDisguiseCodeByPath={editedDisguiseCodeByPath}
          onDisguiseCodeChange={onDisguiseCodeChange}
          onLoadMoreNews={onLoadMoreNews}
          subscribedNews={subscribedNews}
          keywordGroups={keywordGroups}
          subscribedKeywordIds={subscribedKeywordIds}
          onToggleKeywordSubscription={onToggleKeywordSubscription}
          techBlogCompanies={techBlogCompanies}
          onLoadMoreTechBlog={onLoadMoreTechBlog}
          geekNews={geekNews}
          hackerNews={hackerNews}
          onLoadMoreGeekNews={onLoadMoreGeekNews}
          techFeedSubscription={techFeedSubscription}
          onToggleTechFeedSubscription={onToggleTechFeedSubscription}
          fontSize={fontSize}
          colorTheme={colorTheme}
          jobFilter={jobFilter}
          onJobFilterChange={setJobFilter}
          searchReveal={searchReveal}
          editorHandleRef={editorHandleRef}
          onCursorChange={onCursorChange}
          onContentChange={onContentChange}
          onSave={onSave}
        />
      )}
      {activeTabId === undefined && <EmptyEditor />}
    </section>
  )
}

type FileEditorProps = {
  newsCategories: NewsCategory[]
  path: string
  isNewsRevealed: boolean
  editedDisguiseCodeByPath: Record<string, string>
  onDisguiseCodeChange: (path: string, code: string) => void
  onLoadMoreNews: (category: string) => void
  subscribedNews: SubscribedNews
  keywordGroups: KeywordGroup[]
  subscribedKeywordIds: Set<number>
  onToggleKeywordSubscription: (keywordId: number) => void
  techBlogCompanies: TechBlogCompany[]
  onLoadMoreTechBlog: (sourceId: number) => void
  geekNews: GeekNews
  hackerNews: HackerNewsItems
  onLoadMoreGeekNews: () => void
  techFeedSubscription: TechFeedSubscriptionSources
  onToggleTechFeedSubscription: (keywordId: number) => void
  fontSize: number
  colorTheme: ColorTheme
  jobFilter: JobFilter
  onJobFilterChange: (filter: JobFilter) => void
  searchReveal: SearchReveal | undefined
  // 메뉴가 에디터에 일을 시키는 손잡이를 넣을 곳
  editorHandleRef: Ref<EditorHandle | undefined>
  onCursorChange: (position: CursorPosition) => void
  onContentChange: (path: string, content: string) => void
  onSave: (path: string, content: string) => void
}

// 뉴스 파일 하나에 에디터 모델(파일 내용)을 두 개 둔다: 위장 코드는 탭 경로 그대로,
// 뉴스 배열은 이 표시를 앞에 붙인 경로. 경로가 다르면 Monaco가 스크롤 위치도 따로 기억한다
const NEWS_MODEL_PREFIX = 'news-reveal://'

// 뉴스 파일(카테고리 파일·구독한 키워드 기사 파일·기술 블로그 파일·테크 피드 파일)은 평소엔 고칠 수 있는 위장 코드를, Alt+X를 누르는 동안엔 기사를 읽기 전용으로 연다.
// 약관 탭은 약관 글을, 프로젝트 파일(package.json 등)은 가짜 코드를 읽기 전용으로 연다. 탐색기에서 만든 파일은 빈 파일로 열어 입력할 수 있다
function FileEditor({
  newsCategories,
  path,
  isNewsRevealed,
  editedDisguiseCodeByPath,
  onDisguiseCodeChange,
  onLoadMoreNews,
  subscribedNews,
  keywordGroups,
  subscribedKeywordIds,
  onToggleKeywordSubscription,
  techBlogCompanies,
  onLoadMoreTechBlog,
  geekNews,
  hackerNews,
  onLoadMoreGeekNews,
  techFeedSubscription,
  onToggleTechFeedSubscription,
  fontSize,
  colorTheme,
  jobFilter,
  onJobFilterChange,
  searchReveal,
  editorHandleRef,
  onCursorChange,
  onContentChange,
  onSave,
}: FileEditorProps) {
  // 지금 폴더 구조 테마의 파일 배치. 이 경로가 어떤 파일인지(뉴스·기술 블로그·테크 피드·프로젝트 파일) 여기서 알아낸다
  const layout = useWorkspaceLayout()
  // 채용공고 파일(jobs/dev/backend.md …)이면 그 직무, 아니면 undefined. 채용공고는 에디터 대신 미리보기 화면으로 바로 보인다 (#229)
  const jobCategory = findJobCategory(layout.jobsFolderPath, path)
  const newsCategory = layout.findNewsCategory(newsCategories, path)
  const techBlogCompany = layout.findTechBlogCompany(techBlogCompanies, path)
  const isSubscribedNewsFile = path === layout.subscribedNewsFilePath
  const isGeekNewsFile = path === layout.geekNewsFilePath
  const isHackerNewsFile = path === layout.hackerNewsFilePath
  // 키워드 파일(#177)인지. 위장 없이 처음부터 키워드 목록이 보이고, 줄 옆을 눌러 구독한다
  const isKeywordFile = path === layout.keywordFilePath
  // 테크 피드 subscription 폴더의 키워드 파일(위장 없이 늘 보임, 줄 옆 점으로 구독)과 구독한 글 파일(위장 + Z)
  const isTechFeedKeywordsFile = path === layout.techFeedKeywordsFilePath
  const isTechFeedSubscribedFile = path === layout.techFeedSubscribedFilePath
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
  // 에디터에 넘길 모델 경로. 뉴스를 보여줄 때만 뉴스 모델 경로로 바꾼다
  const modelPath = isShowingNews ? NEWS_MODEL_PREFIX + path : path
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
      return editedDisguiseCodeByPath[path] ?? layout.toDisguiseCode(path)
    }
    // 뉴스 배열은 터미널 cat과 같은 함수로 만든다 (newsFileContent.ts)
    const newsContent = toNewsFileContentByPath(
      path,
      {
        newsCategories,
        subscribedNews,
        keywordGroups,
        techBlogCompanies,
        geekNews,
        hackerNews,
        techFeedSubscription,
      },
      layout,
    )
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

  // 키워드 파일의 브레이크포인트: 구독한 키워드 줄에 점을 찍고, 키워드 줄을 누르면 그 키워드를 구독, 해제한다.
  // 줄 번호와 키워드 id는 파일 글을 만드는 함수(toKeywordFile)가 같이 돌려준다. 키워드 파일이 아니면 undefined
  // 테크 피드 키워드 파일도 같은 방식이다. 구독 목록과 토글 함수만 테크 피드 것을 쓴다
  const toBreakpoints = (): EditorBreakpoints | undefined => {
    if (isKeywordFile) {
      const { keywordLines } = toKeywordFile(
        keywordGroups,
        newsCategories,
        toNewsCodeStyle(path),
      )
      return toKeywordBreakpoints(
        keywordLines,
        subscribedKeywordIds,
        onToggleKeywordSubscription,
      )
    }
    if (isTechFeedKeywordsFile) {
      const { keywordLines } = toTechFeedKeywordsFile(
        techFeedSubscription.keywordGroups,
        newsCategories,
        toNewsCodeStyle(path),
      )
      return toKeywordBreakpoints(
        keywordLines,
        techFeedSubscription.subscribedKeywordIds,
        onToggleTechFeedSubscription,
      )
    }
    return undefined
  }

  // 구독한 글 파일에서 마우스를 올리거나 누를 자리: 블록마다 변수 이름과 "더 보기" 줄.
  // 글을 보여 주는 동안(Z)에만 넘긴다. 위장 코드에는 자리가 없다
  const toHotspots = (): EditorHotspots | undefined => {
    if (techFeedSubscribedFile === undefined || !isShowingNews) {
      return undefined
    }
    const spots = techFeedSubscribedFile.keywordSpots
    const toTarget = (id: string) => {
      const spot = spots[Number(id)]
      const block = techFeedSubscription.subscribedBlocks.find(
        (item) => item.keywordId === spot.keywordId,
      )
      return {
        keywordId: spot.keywordId,
        word: spot.word,
        totalCount: block?.totalCount ?? 0,
      }
    }
    return {
      // 자리 id는 keywordSpots 안의 위치
      spots: spots.map((spot, index) => ({ ...spot, id: String(index) })),
      onEnter: (id, anchor) => keywordPopover.hoverStart(toTarget(id), anchor),
      onLeave: keywordPopover.scheduleClose,
      onClick: (id, anchor) => keywordPopover.clickOpen(toTarget(id), anchor),
    }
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
      return () => onLoadMoreNews(newsCategory.category)
    }
    if (techBlogCompany) {
      return () => onLoadMoreTechBlog(techBlogCompany.sourceId)
    }
    if (isGeekNewsFile) {
      return onLoadMoreGeekNews
    }
    return undefined
  }

  return (
    <>
      <div className={styles.breadcrumbs}>
        {pathSegments.slice(0, -1).map((folderName, index) => (
          <span key={index} className={styles.breadcrumb}>
            {folderName}
            <i className="codicon codicon-chevron-right" />
          </span>
        ))}
        <FileIcon fileName={fileName} />
        <span>{fileName}</span>
        {/* [React] 뉴스를 보여주는 동안만 경로 표시줄 끝에 배열 이름('realTimeNews' / 'subscribedNews' / '기술_블로그' / '긱뉴스' / '인기글')을 붙인다 (위장 중에는 숨긴다) */}
        {isShowingNews && (
          <>
            <i className="codicon codicon-chevron-right" />
            <i
              className={`codicon codicon-symbol-variable ${styles.symbolIcon}`}
            />
            <span>{toVariableName()}</span>
          </>
        )}
      </div>
      {/* [React] key: 다른 직무 파일로 가면 화면을 새로 만든다. 앞 직무의 공고가 잠깐 남아 보이지 않는다 */}
      {jobCategory ? (
        <JobPostingView
          key={jobCategory}
          category={jobCategory}
          filter={jobFilter}
          onFilterChange={onJobFilterChange}
        />
      ) : (
        <div className={styles.editor}>
          <NewsEditor
            path={modelPath}
            languageId={getFileType(fileName).languageId}
            content={toFileContent()}
            fontSize={fontSize}
            colorTheme={colorTheme}
            // 뉴스 파일은 위장 코드를 보여 줄 때만 입력할 수 있다 (뉴스를 보여 주는 동안은 읽기 전용)
            isReadOnly={
              isShowingNews ||
              isKeywordFile ||
              isTechFeedKeywordsFile ||
              policyDocument !== undefined ||
              projectFile !== undefined
            }
            // Command Palette 검색 결과는 뉴스 모델 기준이라 경로를 뉴스 모델 경로로 바꿔 넘긴다.
            // 위장 중이면 경로가 달라 그대로 기다렸다가, Alt+X를 누르는 순간 그 줄로 이동한다
            searchReveal={
              searchReveal && {
                ...searchReveal,
                path: NEWS_MODEL_PREFIX + searchReveal.path,
              }
            }
            handleRef={editorHandleRef}
            onCursorChange={onCursorChange}
            // 위장 코드를 고치면 "저장 안 됨"(●)으로 보지 않고, 고친 코드를 바로 위장 코드로 쓴다 (메모리에만)
            onContentChange={
              isNewsFile ? onDisguiseCodeChange : onContentChange
            }
            onSave={isNewsFile ? onDisguiseCodeChange : onSave}
            // 뉴스를 보여주는 중일 때만 끝까지 스크롤하면 다음 20개를 불러온다 (위장 코드에서는 안 부른다)
            onScrollToEnd={isShowingNews ? toLoadMore() : undefined}
            // 파일 내용은 한 줄 그대로 두고 화면에서만 접는다. 줄 번호, 검색, 터미널 grep은 한 줄 단위 그대로다
            wordWrap={isWrappedFile}
            // 키워드 파일에서만 줄 번호 옆 점(브레이크포인트)을 찍고 누를 수 있다. 다른 파일은 undefined라 지금과 같다
            breakpoints={toBreakpoints()}
            // 구독한 글 파일에서만 변수 이름과 "더 보기" 줄에 마우스를 올리거나 누를 수 있다
            // 구독한 기사 파일도 같다 (창은 파일마다 따로)
            hotspots={toHotspots() ?? toSubscribedNewsHotspots()}
          />
        </div>
      )}
      {/* [React] 창이 열려 있고 글을 보여 주는 동안에만 그린다 */}
      {isPopoverVisible && keywordPopover.popover && (
        <KeywordArticlesPopover
          popover={keywordPopover.popover}
          onMouseEnter={keywordPopover.enterPopover}
          onMouseLeave={keywordPopover.leavePopover}
          // 테크 피드 글을 20개씩 받고, 창 안에서는 { title, link, discussion?, content?, source, date } 모양으로 보인다
          loadPage={getTechFeedKeywordArticles}
          toFields={toKeywordPopoverFields}
          typeName={TECH_FEED_ARTICLE_TYPE_NAME}
        />
      )}
      {/* [React] 구독한 기사 창이 열려 있고 구독한 기사 파일에서 기사를 보여 주는 동안에만 그린다.
          기사는 카테고리 파일과 같은 { title, content, link, source, date } 모양이고, 제목 줄 아래에 NewsData 출처가 보인다 */}
      {isSubscribedNewsPopoverVisible && subscribedNewsPopover.popover && (
        <KeywordArticlesPopover
          popover={subscribedNewsPopover.popover}
          onMouseEnter={subscribedNewsPopover.enterPopover}
          onMouseLeave={subscribedNewsPopover.leavePopover}
          loadPage={getSubscribedKeywordNews}
          toFields={toArticleFields}
          typeName={SUBSCRIBED_NEWS_ARTICLE_TYPE_NAME}
          attribution={NEWS_DATA_ATTRIBUTION}
        />
      )}
    </>
  )
}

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

// 키워드 파일의 브레이크포인트: 구독한 키워드 줄에 점을 찍고, 키워드 줄을 누르면 그 키워드를 구독, 해제한다
function toKeywordBreakpoints(
  keywordLines: KeywordLine[],
  subscribedKeywordIds: Set<number>,
  onToggle: (keywordId: number) => void,
): EditorBreakpoints {
  return {
    lines: keywordLines
      .filter((line) => subscribedKeywordIds.has(line.keywordId))
      .map((line) => line.lineNumber),
    targetLines: keywordLines.map((line) => line.lineNumber),
    onToggle: (lineNumber) => {
      const keywordLine = keywordLines.find(
        (line) => line.lineNumber === lineNumber,
      )
      if (keywordLine) {
        onToggle(keywordLine.keywordId)
      }
    },
  }
}

const EMPTY_EDITOR_SHORTCUTS = [
  { label: 'Show All Commands', keys: 'Cmd+Shift+P' },
  { label: 'Go to File', keys: 'Cmd+P' },
  { label: 'Find in Files', keys: 'Cmd+Shift+F' },
  { label: 'Toggle Terminal', keys: 'Ctrl+`' },
]

// 탭을 모두 닫았을 때 보이는 단축키 안내
function EmptyEditor() {
  // 단축키를 지금 OS 모양(⇧⌘P / Ctrl+Shift+P)으로 바꿔 주는 함수
  const shortcut = useShortcutFormatter()
  return (
    <div className={styles.emptyEditor}>
      {EMPTY_EDITOR_SHORTCUTS.map((item) => (
        <div key={item.label} className={styles.shortcut}>
          <span>{item.label}</span>
          <kbd>{shortcut(item.keys)}</kbd>
        </div>
      ))}
    </div>
  )
}
