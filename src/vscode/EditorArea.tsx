import { FileIcon } from './FileIcon'
import { NewsEditor } from './NewsEditor'
import { JobPostingView } from './JobPostingView'
import { EditorTabs } from './EditorTabs'
import { isFileTab, toWebTab, toWebTabId } from './useEditorTabs'
import { CommunityView } from './CommunityView'
import { WebPageView } from './WebPageView'
import { useShortcutFormatter } from './usePlatform'
import { WelcomePage } from './WelcomePage'
import { findWelcomeGuide } from './welcomeGuide'
import { ReportView } from './ReportView'
import styles from './EditorArea.module.css'
import { FilePopovers } from './FilePopovers'
import { useFileEditor } from './useFileEditor'
import type { WorkbenchState } from './useWorkbench'

type EditorAreaProps = {
  // App이 useWorkbench()로 만든 상태와 동작. 열린 탭, 파일 내용, 뉴스, 구독을 여기서 꺼낸다
  workbench: WorkbenchState
}

// 가운데 에디터 영역: 탭 줄과 고른 탭의 내용(도움말, 게임, 파일)
export function EditorArea({ workbench }: EditorAreaProps) {
  const { editorTabs, gameWindow } = workbench
  const { activeTabId } = editorTabs
  // 보고 있는 탭이 웹 페이지 탭이면 { kind: 'web', page }, 아니면 undefined
  const webTab = toWebTab(activeTabId)
  // 보고 있는 탭이 도움말 탭이면 그 도움말(개발자용 또는 비개발자용), 아니면 undefined
  const welcomeGuide = findWelcomeGuide(activeTabId, 'vscode')
  return (
    // 터미널을 크게 볼 때는 쓰던 글이 남게 지우지 않고 숨긴다
    <section className={styles.editorArea} hidden={workbench.isPanelMaximized}>
      <EditorTabs
        openTabIds={editorTabs.openTabIds}
        activeTabId={activeTabId}
        dirtyPaths={workbench.dirtyFiles.dirtyPaths}
        onSelectTab={editorTabs.selectTab}
        onCloseTab={workbench.closeEditorTab}
        onCloseOtherTabs={() => workbench.closeTabsExcept(activeTabId)}
        onCloseAllTabs={() => workbench.closeTabsExcept(undefined)}
        onRun={workbench.layout.showPanel}
        onOpenAgent={workbench.openAgent}
      />
      {/* [React] welcomeGuide가 있을 때만(도움말 탭) 도움말을 그린다.
          key가 바뀌면 React가 화면을 새로 만들어서, 다른 도움말로 옮기면 스크롤이 맨 위에서 시작한다 */}
      {welcomeGuide && (
        <WelcomePage
          key={activeTabId}
          guide={welcomeGuide}
          onOpenFile={editorTabs.openTab}
        />
      )}
      {/* 다른 탭을 보는 동안에도 지우지 않고 숨긴다(hidden). 급히 탭을 바꿔도 쓰던 글이 남고, 탭을 닫으면 사라진다 */}
      {editorTabs.openTabIds.includes(toWebTabId('community')) && (
        <div className={styles.community} hidden={webTab?.page !== 'community'}>
          <CommunityView
            memberId={workbench.member?.id}
            isAdmin={workbench.isAdmin}
            listRequestCount={workbench.communityListRequestCount}
            handledReportCount={workbench.handledReportCount}
            onSignInRequired={() => workbench.signInFlow.open()}
            onError={workbench.notification.show}
          />
        </div>
      )}
      {/* [React] webTab이 있을 때만(웹 페이지 탭) 게임 화면을 그린다 */}
      {webTab?.page === 'reports' && <ReportView workbench={workbench} />}
      {webTab && webTab.page !== 'community' && webTab.page !== 'reports' && (
        <WebPageView
          page={webTab.page}
          isInWindow={gameWindow?.content === webTab.page}
          onOpenWindow={(page) => workbench.setGameWindow({ content: page })}
        />
      )}
      {isFileTab(activeTabId) && (
        <FileEditor workbench={workbench} path={activeTabId} />
      )}
      {activeTabId === undefined && <EmptyEditor />}
    </section>
  )
}

type FileEditorProps = {
  workbench: WorkbenchState
  // 보고 있는 파일 탭의 경로
  path: string
}

// 파일 탭의 내용: 경로 표시줄과 에디터(채용공고 파일이면 채용공고 화면). 무엇을 보일지는 useFileEditor가 정한다
function FileEditor({ workbench, path }: FileEditorProps) {
  const fileEditor = useFileEditor(workbench, path)
  const { jobCategory, fileName, pathSegments, isShowingNews } = fileEditor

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
            <span>{fileEditor.variableName}</span>
          </>
        )}
      </div>
      {/* [React] key: 다른 직무 파일로 가면 화면을 새로 만든다. 앞 직무의 공고가 잠깐 남아 보이지 않는다 */}
      {jobCategory ? (
        <JobPostingView
          key={jobCategory}
          category={jobCategory}
          filter={workbench.jobFilter}
          onFilterChange={workbench.setJobFilter}
        />
      ) : (
        <div className={styles.editor}>
          {/* [React] {...객체}: 객체 안의 값을 하나씩 props로 넘긴다 */}
          <NewsEditor
            {...fileEditor.editor}
            handleRef={workbench.editorHandleRef}
            fontSize={workbench.fontSize}
            colorTheme={workbench.colorTheme}
          />
        </div>
      )}
      <FilePopovers fileEditor={fileEditor} />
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
