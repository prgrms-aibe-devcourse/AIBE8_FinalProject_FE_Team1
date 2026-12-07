import type { NewsCategory } from '../api/news'
import { findNewsCategory } from '../domains/news/newsFiles'
import { findPolicyDocument } from '../domains/policy/policyDocuments'
import {
  REALTIME_NEWS_VARIABLE_NAME,
  toNewsFileContent,
} from '../domains/news/toNewsFileContent'
import { FileIcon } from './FileIcon'
import { getFileType } from './fileTypes'
import {
  NewsEditor,
  type CursorPosition,
  type SearchReveal,
} from './NewsEditor'
import type { AgentTab } from './SecondarySideBar'
import { EditorTabs } from './EditorTabs'
import { WELCOME_TAB_ID } from './useEditorTabs'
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
}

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
}: EditorAreaProps) {
  const isFileOpen = activeTabId !== undefined && activeTabId !== WELCOME_TAB_ID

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
      {isFileOpen && (
        <FileEditor
          newsCategories={newsCategories}
          path={activeTabId}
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
  searchReveal: SearchReveal | undefined
  onCursorChange: (position: CursorPosition) => void
  onContentChange: (path: string, content: string) => void
  onSave: (path: string, content: string) => void
}

// 뉴스 파일은 기사를, 약관 탭은 약관 글을, 프로젝트 파일(package.json 등)은 가짜 코드를 읽기 전용으로 연다.
// 탐색기에서 만든 파일은 빈 파일로 열어 입력할 수 있다
function FileEditor({
  newsCategories,
  path,
  searchReveal,
  onCursorChange,
  onContentChange,
  onSave,
}: FileEditorProps) {
  const newsCategory = findNewsCategory(newsCategories, path)
  // 이용약관·개인정보처리방침 탭이면 그 문서, 아니면 undefined
  const policyDocument = findPolicyDocument(path)
  // package.json, src/App.tsx 같은 가짜 프로젝트 파일이면 그 파일, 아니면 undefined
  const projectFile = findProjectFile(path)
  // 약관 탭 id('policy://이용약관.md')는 폴더 경로가 아니므로 파일 이름만 보여준다
  const pathSegments = policyDocument
    ? [policyDocument.fileName]
    : path.split('/')
  const fileName = pathSegments[pathSegments.length - 1]

  // 에디터에 처음 넣을 글: 뉴스 파일이면 기사 배열, 약관 탭이면 약관 글, 아니면 빈 파일
  const toFileContent = () => {
    if (newsCategory) {
      return toNewsFileContent(newsCategory)
    }
    if (policyDocument) {
      return policyDocument.content
    }
    return projectFile?.content ?? ''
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
        {newsCategory && (
          <>
            <i className="codicon codicon-chevron-right" />
            <i
              className={`codicon codicon-symbol-variable ${styles.symbolIcon}`}
            />
            <span>{REALTIME_NEWS_VARIABLE_NAME}</span>
          </>
        )}
      </div>
      <div className={styles.editor}>
        <NewsEditor
          path={path}
          languageId={getFileType(fileName).languageId}
          content={toFileContent()}
          isReadOnly={
            newsCategory !== undefined ||
            policyDocument !== undefined ||
            projectFile !== undefined
          }
          searchReveal={searchReveal}
          onCursorChange={onCursorChange}
          onContentChange={onContentChange}
          onSave={onSave}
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
