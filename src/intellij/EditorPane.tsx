import { useState, type MouseEvent } from 'react'
import { ContextMenu } from '../vscode/ContextMenu'
import { isFileTab, toWebTab, toWebTabId } from '../vscode/useEditorTabs'
import { CommunityView } from '../vscode/CommunityView'
import { getNodeName } from '../vscode/useExplorerTree'
import { useShortcutFormatter } from '../vscode/usePlatform'
import type { WorkbenchState } from '../vscode/useWorkbench'
import { WebPageView } from '../vscode/WebPageView'
import { findWelcomeGuide } from '../vscode/welcomeGuide'
import { WelcomePage } from '../vscode/WelcomePage'
import { FileKindIcon } from './FileKindIcon'
import { IdeFileEditor } from './IdeFileEditor'
import { IdeIcon } from './IdeIcon'
import { toFileKind } from './projectTree'
import { toTabPath } from './tabPath'
import { ToolWindowAction } from './ToolWindowAction'
import { useEditorFont } from './useEditorFont'
import { ReportView } from '../vscode/ReportView'
import styles from './EditorPane.module.css'

type EditorPaneProps = {
  workbench: WorkbenchState
}

// 가운데 에디터 영역: 위에 탭, 아래에 지금 보는 탭의 내용. 열린 탭이 없으면 단축키 안내가 보인다.
// VSCode 화면의 EditorArea와 짝이고, 탭 종류에 따라 그리는 부품은 같은 것을 쓴다
export function EditorPane({ workbench }: EditorPaneProps) {
  const { editorTabs, dirtyFiles, gameWindow } = workbench
  const { activeTabId } = editorTabs
  const isFontReady = useEditorFont()
  // [React] useState: 탭 줄의 점 세 개 메뉴를 띄울 위치. undefined면 닫혀 있다
  const [tabMenuPosition, setTabMenuPosition] = useState<{
    x: number
    y: number
  }>()
  // [React] 여기서 return하면 아래 탭과 에디터는 그려지지 않는다
  if (activeTabId === undefined) {
    return (
      <section className={styles.pane} aria-label="Editor">
        <EmptyEditor />
      </section>
    )
  }

  const welcomeGuide = findWelcomeGuide(activeTabId, 'intellij')
  const webTab = toWebTab(activeTabId)

  const openTabMenu = (event: MouseEvent<HTMLButtonElement>) => {
    // 이 클릭이 창 전체까지 올라가면 메뉴가 "바깥을 눌렀다"고 보고 바로 닫히므로 막는다
    event.stopPropagation()
    const button = event.currentTarget.getBoundingClientRect()
    setTabMenuPosition({ x: button.right, y: button.bottom })
  }

  return (
    <section className={styles.pane} aria-label="Editor">
      <div className={styles.tabBar}>
        <div className={styles.tabs}>
          {/* [React] map: 열린 탭마다 하나씩 그린다 */}
          {editorTabs.openTabIds.map((tabId) => (
            <EditorTab
              key={tabId}
              tabId={tabId}
              isActive={tabId === activeTabId}
              isDirty={dirtyFiles.dirtyPaths.has(tabId)}
              onSelect={() => editorTabs.selectTab(tabId)}
              onClose={() => workbench.closeEditorTab(tabId)}
            />
          ))}
        </div>
        <ToolWindowAction
          icon="moreVertical"
          label="Tab options"
          onClick={openTabMenu}
        />
        {/* [React] 위치가 정해졌을 때만 메뉴를 그린다 */}
        {tabMenuPosition && (
          <ContextMenu
            {...tabMenuPosition}
            alignsRight
            items={[
              {
                label: 'Close Other Tabs',
                isDisabled: editorTabs.openTabIds.length < 2,
                onSelect: () => workbench.closeTabsExcept(activeTabId),
              },
              {
                label: 'Close All Tabs',
                // 탭이 모두 닫히면 이 메뉴도 그려지지 않는다. 다시 탭을 열 때 메뉴가 떠 있지 않게 위치도 비운다
                onSelect: () => {
                  setTabMenuPosition(undefined)
                  workbench.closeTabsExcept(undefined)
                },
              },
            ]}
            onClose={() => setTabMenuPosition(undefined)}
          />
        )}
      </div>
      <div className={styles.content}>
        {/* [React] 조건 && 요소: 지금 보는 탭의 종류에 맞는 화면 하나만 그려진다 */}
        {welcomeGuide && (
          <WelcomePage
            key={activeTabId}
            guide={welcomeGuide}
            onOpenFile={editorTabs.openTab}
          />
        )}
        {/* 자유게시판은 다른 탭을 보는 동안에도 지우지 않고 숨긴다(hidden). 급히 탭을 바꿔도 쓰던 글이 남고, 탭을 닫으면 사라진다 */}
        {editorTabs.openTabIds.includes(toWebTabId('community')) && (
          <div
            className={styles.community}
            hidden={webTab?.page !== 'community'}
          >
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
        {webTab?.page === 'reports' && <ReportView workbench={workbench} />}
        {webTab && webTab.page !== 'community' && webTab.page !== 'reports' && (
          <WebPageView
            page={webTab.page}
            isInWindow={gameWindow?.content === webTab.page}
            onOpenWindow={(page) => workbench.setGameWindow({ content: page })}
          />
        )}
        {/* [React] 글꼴을 받은 뒤에만 에디터를 그린다 */}
        {isFileTab(activeTabId) && isFontReady && (
          <IdeFileEditor workbench={workbench} path={activeTabId} />
        )}
      </div>
    </section>
  )
}

type EditorTabProps = {
  tabId: string
  isActive: boolean
  // 고치고 아직 저장하지 않은 파일인지. 이름 앞에 *가 붙는다
  isDirty: boolean
  onSelect: () => void
  onClose: () => void
}

function EditorTab({
  tabId,
  isActive,
  isDirty,
  onSelect,
  onClose,
}: EditorTabProps) {
  const fileName = getNodeName(toTabPath(tabId))
  return (
    <div className={isActive ? styles.activeTab : styles.tab}>
      <button type="button" className={styles.tabName} onClick={onSelect}>
        {toWebTab(tabId) ? (
          <IdeIcon name="html" />
        ) : (
          <FileKindIcon kind={toFileKind(fileName)} />
        )}
        {isDirty && '*'}
        {fileName}
      </button>
      <button
        type="button"
        className={styles.closeButton}
        aria-label={`Close ${fileName}`}
        onClick={onClose}
      >
        <IdeIcon name="closeSmall" />
      </button>
    </div>
  )
}

// 실제로 동작하는 단축키만 안내한다
const EMPTY_EDITOR_HINTS = [
  { label: 'Search Everywhere', keys: 'Double Shift' },
  { label: 'Go to File', keys: 'Cmd+P' },
  { label: 'Project Window', keys: 'Cmd+B' },
  { label: 'Terminal', keys: 'Alt+F12' },
]

function EmptyEditor() {
  // 설정에서 고른 운영체제에 맞춰 'Cmd+P'를 '⌘P'나 'Ctrl+P'로 바꾸는 함수
  const shortcut = useShortcutFormatter()
  return (
    <dl className={styles.empty}>
      {EMPTY_EDITOR_HINTS.map(({ label, keys }) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{shortcut(keys)}</dd>
        </div>
      ))}
    </dl>
  )
}
