import type { NewsCategory } from '../domains/news/useNewsCategories'
import { findNewsCategory } from '../domains/news/newsFiles'
import { findPolicyDocument } from '../domains/policy/policyDocuments'
import { REALTIME_NEWS_VARIABLE_NAME } from '../domains/news/toNewsFileContent'
import {
  TECH_BLOG_FILE_PATH,
  TECH_BLOG_VARIABLE_NAME,
  type TechBlog,
} from '../domains/blog/techBlogFile'
import {
  GEEKNEWS_FILE_PATH,
  GEEKNEWS_VARIABLE_NAME,
  HACKER_NEWS_FILE_PATH,
  HACKER_NEWS_TOP_VARIABLE_NAME,
  type GeekNews,
} from '../domains/techfeed/techFeedFiles'
import type { HackerNewsItems } from '../api/techFeed'
import { toDisguiseCode } from './disguiseCode'
import { toNewsFileContentByPath } from './newsFileContent'
import { FileIcon } from './FileIcon'
import { getFileType } from './fileTypes'
import {
  NewsEditor,
  type CursorPosition,
  type SearchReveal,
} from './NewsEditor'
import type { AgentTab } from './SecondarySideBar'
import { EditorTabs } from './EditorTabs'
import {
  SettingsPage,
  type SettingSection,
  type SettingsValues,
} from './SettingsPage'
import type { ColorTheme } from './colorThemes'
import {
  isFileTab,
  MY_PAGE_TAB_ID,
  SETTINGS_TAB_ID,
  WELCOME_TAB_ID,
} from './useEditorTabs'
import { MyPage } from './MyPage'
import type { Member } from '../api/member'
import { useShortcutFormatter } from './usePlatform'
import { WelcomePage } from './WelcomePage'
import { findProjectFile } from './workspaceFiles'
import styles from './EditorArea.module.css'

type EditorAreaProps = {
  newsCategories: NewsCategory[]
  openTabIds: string[]
  activeTabId: string | undefined
  onOpenFile: (path: string) => void
  onSelectTab: (tabId: string) => void
  onCloseTab: (tabId: string) => void
  dirtyPaths: Set<string>
  searchReveal: SearchReveal | undefined
  onCursorChange: (position: CursorPosition) => void
  onContentChange: (path: string, content: string) => void
  onSave: (path: string, content: string) => void
  onRun: () => void
  onOpenAgent: (tab: AgentTab) => void
  // Z 키를 누르고 있어서 뉴스 파일의 위장 코드 대신 뉴스를 보여줄 때 true
  isNewsRevealed: boolean
  // 뉴스를 끝까지 스크롤하면 그 카테고리의 다음 20개를 불러온다
  onLoadMoreNews: (category: string) => void
  // 기술 블로그 파일(techBlog.tsx)에 보여줄 글
  techBlog: TechBlog
  // 기술 블로그를 끝까지 스크롤하면 다음 20개를 불러온다
  onLoadMoreTechBlog: () => void
  // 테크 피드 파일(geeknews.ts·hackernews.ts)에 보여줄 글
  geekNews: GeekNews
  hackerNews: HackerNewsItems
  // GeekNews를 끝까지 스크롤하면 다음 20개를 불러온다 (HN은 개수가 정해져 있어 더 불러오지 않는다)
  onLoadMoreGeekNews: () => void
  // 설정 탭에서 보고 바꾸는 값. 에디터 글자 크기도 여기서 읽는다
  settings: SettingsValues
  // 설정 탭을 열 때 보여 줄 목차. id가 바뀌면 설정 탭을 그 목차로 새로 그린다
  settingsOpenRequest: SettingsOpenRequest
  // 마이페이지 탭에 보여 줄 내 정보 (비로그인이면 undefined)와 닉네임 바꾸기
  member: Member | undefined
  onNicknameChange: (nickname: string) => Promise<void>
  // 마이페이지 Delete Account → 회원 탈퇴
  onWithdraw: (password: string) => Promise<void>
}

export type SettingsOpenRequest = { section: SettingSection; id: number }

export function EditorArea({
  newsCategories,
  openTabIds,
  activeTabId,
  onOpenFile,
  onSelectTab,
  onCloseTab,
  dirtyPaths,
  searchReveal,
  onCursorChange,
  onContentChange,
  onSave,
  onRun,
  onOpenAgent,
  isNewsRevealed,
  onLoadMoreNews,
  techBlog,
  onLoadMoreTechBlog,
  geekNews,
  hackerNews,
  onLoadMoreGeekNews,
  settings,
  settingsOpenRequest,
  member,
  onNicknameChange,
  onWithdraw,
}: EditorAreaProps) {
  return (
    <section className={styles.editorArea}>
      <EditorTabs
        openTabIds={openTabIds}
        activeTabId={activeTabId}
        dirtyPaths={dirtyPaths}
        onSelectTab={onSelectTab}
        onCloseTab={onCloseTab}
        onRun={onRun}
        onOpenAgent={onOpenAgent}
      />
      {activeTabId === WELCOME_TAB_ID && (
        <WelcomePage newsCategories={newsCategories} onOpenFile={onOpenFile} />
      )}
      {activeTabId === SETTINGS_TAB_ID && (
        // [React] key가 바뀌면 컴포넌트를 처음부터 다시 그려서, 고른 목차가 처음 값으로 들어간다
        <SettingsPage
          key={settingsOpenRequest.id}
          initialSection={settingsOpenRequest.section}
          {...settings}
        />
      )}
      {/* [React] 마이페이지 탭을 보고 있을 때만 그린다 */}
      {activeTabId === MY_PAGE_TAB_ID && (
        <MyPage
          member={member}
          onNicknameChange={onNicknameChange}
          onWithdraw={onWithdraw}
        />
      )}
      {isFileTab(activeTabId) && (
        <FileEditor
          newsCategories={newsCategories}
          path={activeTabId}
          isNewsRevealed={isNewsRevealed}
          onLoadMoreNews={onLoadMoreNews}
          techBlog={techBlog}
          onLoadMoreTechBlog={onLoadMoreTechBlog}
          geekNews={geekNews}
          hackerNews={hackerNews}
          onLoadMoreGeekNews={onLoadMoreGeekNews}
          fontSize={settings.fontSize}
          colorTheme={settings.colorTheme}
          searchReveal={searchReveal}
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
  onLoadMoreNews: (category: string) => void
  techBlog: TechBlog
  onLoadMoreTechBlog: () => void
  geekNews: GeekNews
  hackerNews: HackerNewsItems
  onLoadMoreGeekNews: () => void
  fontSize: number
  colorTheme: ColorTheme
  searchReveal: SearchReveal | undefined
  onCursorChange: (position: CursorPosition) => void
  onContentChange: (path: string, content: string) => void
  onSave: (path: string, content: string) => void
}

// 뉴스 파일 하나에 에디터 모델(파일 내용)을 두 개 둔다: 위장 코드는 탭 경로 그대로,
// 뉴스 배열은 이 표시를 앞에 붙인 경로. 경로가 다르면 Monaco가 스크롤 위치도 따로 기억한다
const NEWS_MODEL_PREFIX = 'news-reveal://'

// 뉴스 파일(카테고리 파일·기술 블로그 파일·테크 피드 파일)은 기사를, 약관 탭은 약관 글을, 프로젝트 파일(package.json 등)은 가짜 코드를 읽기 전용으로 연다.
// 탐색기에서 만든 파일은 빈 파일로 열어 입력할 수 있다
function FileEditor({
  newsCategories,
  path,
  isNewsRevealed,
  onLoadMoreNews,
  techBlog,
  onLoadMoreTechBlog,
  geekNews,
  hackerNews,
  onLoadMoreGeekNews,
  fontSize,
  colorTheme,
  searchReveal,
  onCursorChange,
  onContentChange,
  onSave,
}: FileEditorProps) {
  const newsCategory = findNewsCategory(newsCategories, path)
  const isTechBlogFile = path === TECH_BLOG_FILE_PATH
  const isGeekNewsFile = path === GEEKNEWS_FILE_PATH
  const isHackerNewsFile = path === HACKER_NEWS_FILE_PATH
  // 위장 코드 + Z 키로 보는 파일인지: 뉴스 카테고리 파일, 기술 블로그 파일, 테크 피드 파일
  const isNewsFile =
    newsCategory !== undefined ||
    isTechBlogFile ||
    isGeekNewsFile ||
    isHackerNewsFile
  // 뉴스 파일이고 Z를 누르고 있을 때만 뉴스 배열을 보여준다. 그 밖에는 위장 코드(또는 일반 파일 내용)
  const isShowingNews = isNewsFile && isNewsRevealed
  // 에디터에 넘길 모델 경로. 뉴스를 보여줄 때만 뉴스 모델 경로로 바꾼다
  const modelPath = isShowingNews ? NEWS_MODEL_PREFIX + path : path
  // 이용약관·개인정보처리방침 탭이면 그 문서, 아니면 undefined
  const policyDocument = findPolicyDocument(path)
  // package.json, src/App.tsx 같은 가짜 프로젝트 파일이면 그 파일, 아니면 undefined
  const projectFile = findProjectFile(path)
  // 약관 탭 id('policy://이용약관.md')는 폴더 경로가 아니므로 파일 이름만 보여준다
  const pathSegments = policyDocument
    ? [policyDocument.fileName]
    : path.split('/')
  const fileName = pathSegments[pathSegments.length - 1]

  // 에디터에 처음 넣을 글: 뉴스 파일이면 (Z를 누르는 중엔) 기사 배열 / (평소엔) 위장 코드,
  // 약관 탭이면 약관 글, 프로젝트 파일이면 가짜 코드, 아니면 빈 파일
  const toFileContent = () => {
    if (isNewsFile && !isShowingNews) {
      return toDisguiseCode(fileName)
    }
    // 뉴스 배열은 터미널 cat과 같은 함수로 만든다 (newsFileContent.ts)
    const newsContent = toNewsFileContentByPath(path, {
      newsCategories,
      techBlog,
      geekNews,
      hackerNews,
    })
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
    if (isTechBlogFile) {
      return TECH_BLOG_VARIABLE_NAME
    }
    if (isGeekNewsFile) {
      return GEEKNEWS_VARIABLE_NAME
    }
    if (isHackerNewsFile) {
      return HACKER_NEWS_TOP_VARIABLE_NAME
    }
    return REALTIME_NEWS_VARIABLE_NAME
  }

  // 끝까지 스크롤하면 다음 20개를 불러올 함수. HN은 더 불러올 글이 없어 undefined
  const toLoadMore = () => {
    if (newsCategory) {
      return () => onLoadMoreNews(newsCategory.category)
    }
    if (isTechBlogFile) {
      return onLoadMoreTechBlog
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
        {/* [React] 뉴스를 보여주는 동안만 경로 표시줄 끝에 배열 이름('실시간_뉴스' / '기술_블로그' / '긱뉴스' / '인기글')을 붙인다 (위장 중에는 숨긴다) */}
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
      <div className={styles.editor}>
        <NewsEditor
          path={modelPath}
          languageId={getFileType(fileName).languageId}
          content={toFileContent()}
          fontSize={fontSize}
          colorTheme={colorTheme}
          isReadOnly={
            isNewsFile ||
            policyDocument !== undefined ||
            projectFile !== undefined
          }
          // Command Palette 검색 결과는 뉴스 모델 기준이라 경로를 뉴스 모델 경로로 바꿔 넘긴다.
          // 위장 중이면 경로가 달라 그대로 기다렸다가, Z를 누르는 순간 그 줄로 이동한다
          searchReveal={
            searchReveal && {
              ...searchReveal,
              path: NEWS_MODEL_PREFIX + searchReveal.path,
            }
          }
          onCursorChange={onCursorChange}
          onContentChange={onContentChange}
          onSave={onSave}
          // 뉴스를 보여주는 중일 때만 끝까지 스크롤하면 다음 20개를 불러온다 (위장 코드에서는 안 부른다)
          onScrollToEnd={isShowingNews ? toLoadMore() : undefined}
        />
      </div>
    </>
  )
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
