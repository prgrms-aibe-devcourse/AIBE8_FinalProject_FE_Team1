import { SalaryStatus } from '../vscode/SalaryStatus'
import { ContactDialog } from '../vscode/ContactDialog'
import { GameWindow } from '../vscode/GameWindow'
import { OmokInviteToasts } from '../vscode/OmokInviteToasts'
import { Sash } from '../vscode/Sash'
import { ServiceIntroDialog } from '../vscode/ServiceIntroDialog'
import { ShortcutsDialog } from '../vscode/ShortcutsDialog'
import { MaterialIconsContext } from '../vscode/useIconTheme'
import { PlatformContext } from '../vscode/usePlatform'
import type { WorkbenchState } from '../vscode/useWorkbench'
import type { SideBarView } from '../vscode/useWorkbenchLayout'
import { WorkspaceLayoutContext } from '../vscode/workspaceLayout'
import { AiChatToolWindow } from './AiChatToolWindow'
import { CommitToolWindow } from './CommitToolWindow'
import { EditorPane } from './EditorPane'
import { FindToolWindow } from './FindToolWindow'
import { IDE_FILE_ICONS } from './ideFileIcons'
import { IdeStatusBar } from './IdeStatusBar'
import { IdeToolbar } from './IdeToolbar'
import { NotificationBalloon } from './NotificationBalloon'
import { ProjectToolWindow } from './ProjectToolWindow'
import { RUN_CONFIGURATIONS } from './runConfigurations'
import { RunToolWindow } from './RunToolWindow'
import { SearchEverywhere } from './SearchEverywhere'
import { ServicesToolWindow } from './ServicesToolWindow'
import { SettingsDialog } from './SettingsDialog'
import { StepDialog } from './StepDialog'
import { TerminalToolWindow } from './TerminalToolWindow'
import { ToolStripe } from './ToolStripe'
import { useIdeShortcuts } from './useIdeShortcuts'
import { useMaximizedTerminal } from './useMaximizedTerminal'
import { useRoomForAiChat } from './useRoomForAiChat'
import { useRunProcess } from './useRunProcess'
import { useTerminalFocus } from './useTerminalFocus'
import styles from './IntellijWorkbench.module.css'

type LeftTool = 'project' | 'commit'

// 왼쪽 창마다 짝이 되는 VSCode 화면의 사이드바. 화면을 바꿔도 보던 창이 이어진다
const LEFT_TOOL_VIEWS: Record<LeftTool, SideBarView> = {
  project: 'explorer',
  commit: 'extensions',
}

type IntellijWorkbenchProps = {
  // 열린 탭, 로그인, 뉴스 같은 상태와 동작 전부. App이 useWorkbench로 한 번만 만들어 넘긴다
  workbench: WorkbenchState
}

// IntelliJ처럼 보이는 전체 화면. VSCode 화면(vscode/Workbench.tsx)과 짝이다.
// 상태와 동작은 모두 workbench에서 받아 쓰고, 여기서는 그리기만 한다
export function IntellijWorkbench({ workbench }: IntellijWorkbenchProps) {
  // [React] 객체에서 필요한 값만 꺼내 같은 이름의 변수로 쓴다
  const {
    layout,
    sideBarWidth,
    panelHeight,
    secondarySideBarWidth,
    signInFlow,
    signUpFlow,
    notification,
  } = workbench

  // 아래쪽에 지금 열려 있는 창. 닫혀 있으면 undefined
  const openPanelTool = layout.isPanelVisible ? layout.panelTool : undefined
  useIdeShortcuts(layout)
  const terminalFocus = useTerminalFocus(
    openPanelTool === 'terminal',
    workbench.openModal !== undefined,
  )
  const upperRef = useRoomForAiChat(workbench)
  const maximizedTerminal = useMaximizedTerminal(
    workbench,
    openPanelTool === 'terminal',
  )

  // 실행 버튼의 상태와 로그. Run 창을 닫아도 남아 있게 여기서 들고 있는다
  const runProcess = useRunProcess(workbench.folderStructureTheme)
  const runConfiguration = RUN_CONFIGURATIONS[workbench.folderStructureTheme]
  const startRun = () => {
    runProcess.start()
    layout.showPanelTool('run')
  }

  // 왼쪽에 지금 열려 있는 창. 닫혀 있으면 undefined.
  // VSCode 화면과 상태를 같이 써서, 그 화면에서 Extensions를 보고 있었으면 Commit 창을 연다.
  // Search처럼 이 화면에 짝이 없는 것을 보고 있었으면 Project 창을 보여 준다
  const visibleLeftTool: LeftTool =
    layout.activeView === LEFT_TOOL_VIEWS.commit ? 'commit' : 'project'
  const openLeftTool = layout.isSideBarVisible ? visibleLeftTool : undefined
  // 열린 창의 버튼을 다시 누르면 닫고, 다른 버튼을 누르면 그 창으로 바꾼다
  const toggleLeftTool = (tool: LeftTool) => {
    if (tool === openLeftTool) {
      layout.toggleSideBar()
      return
    }
    layout.selectView(LEFT_TOOL_VIEWS[tool])
  }

  return (
    // [React] Context.Provider: 안쪽의 모든 컴포넌트가 props를 거치지 않고 value를 꺼내 쓸 수 있게 한다.
    // VSCode 화면과 같이 쓰는 부품이 단축키 표기, 파일 아이콘, 폴더 구조를 여기서 읽는다.
    // 파일 아이콘 자리에는 설정의 아이콘 테마 대신 IntelliJ 아이콘을 넣는다
    <PlatformContext.Provider value={workbench.platform}>
      <MaterialIconsContext.Provider value={IDE_FILE_ICONS}>
        <WorkspaceLayoutContext.Provider value={workbench.workspaceLayout}>
          <div className={styles.window}>
            <IdeToolbar
              workbench={workbench}
              runConfiguration={runConfiguration}
              runProcess={runProcess}
              onRun={startRun}
            />
            <div className={styles.main}>
              <ToolStripe
                label="Left tool windows"
                topButtons={[
                  {
                    icon: 'project',
                    label: 'Project',
                    isOpen: openLeftTool === 'project',
                    onClick: () => toggleLeftTool('project'),
                  },
                  {
                    icon: 'commit',
                    label: 'Commit (게임)',
                    isOpen: openLeftTool === 'commit',
                    onClick: () => toggleLeftTool('commit'),
                  },
                  { icon: 'pullRequests', label: 'Pull Requests' },
                  'separator',
                  { icon: 'structure', label: 'Structure' },
                  { icon: 'moreHorizontal', label: 'More tool windows' },
                ]}
                renderTopExtra={(className) => (
                  <SalaryStatus
                    authState={workbench.auth.authState}
                    className={className}
                  />
                )}
                bottomButtons={[
                  {
                    icon: 'find',
                    label: 'Find',
                    isOpen: openPanelTool === 'find',
                    onClick: () => layout.selectPanelTool('find'),
                  },
                  {
                    icon: 'runToolWindow',
                    label: 'Run',
                    isOpen: openPanelTool === 'run',
                    onClick: () => layout.selectPanelTool('run'),
                    hasLiveDot: runProcess.isRunning,
                  },
                  { icon: 'build', label: 'Build' },
                  {
                    icon: 'services',
                    label: 'Services (게시판)',
                    isOpen: openPanelTool === 'services',
                    onClick: () => layout.selectPanelTool('services'),
                  },
                  {
                    icon: 'terminal',
                    label: 'Terminal',
                    isOpen: openPanelTool === 'terminal',
                    onClick: () => layout.selectPanelTool('terminal'),
                  },
                  { icon: 'problems', label: 'Problems' },
                  { icon: 'vcs', label: 'Version Control' },
                ]}
              />
              {/* 위(Project나 Commit 창, 에디터, AI Chat 창)와 아래(Terminal, Find, Run, Services 창)로 나눈다. 아래 창은 양쪽 창 아래까지 넓게 깔린다 */}
              <div className={styles.center}>
                <div
                  ref={upperRef}
                  className={styles.upper}
                  // 터미널을 크게 볼 때는 쓰던 글이 남게 지우지 않고 숨긴다
                  hidden={maximizedTerminal.isMaximized}
                >
                  {/* [React] key가 바뀌면 컴포넌트를 버리고 새로 만든다.
                      폴더 구조 테마를 바꾸면 펼친 폴더 목록이 새 테마의 처음 상태로 돌아간다.
                      Commit 창을 보거나 창을 닫아도 없애지 않고 숨겨서, 돌아왔을 때 펼친 폴더가 그대로 있게 한다 */}
                  <ProjectToolWindow
                    key={workbench.folderStructureTheme}
                    workbench={workbench}
                    isHidden={openLeftTool !== 'project'}
                    onNewFileStart={maximizedTerminal.restore}
                  />
                  {/* [React] 조건 && 요소: 조건이 true일 때만 그린다 */}
                  {openLeftTool === 'commit' && (
                    <CommitToolWindow workbench={workbench} />
                  )}
                  {/* 왼쪽 창을 닫으면 경계선도 같이 사라진다 */}
                  {openLeftTool && (
                    <Sash
                      orientation="vertical"
                      size={sideBarWidth.size}
                      growDirection={1}
                      onResize={sideBarWidth.resize}
                    />
                  )}
                  <EditorPane workbench={workbench} />
                  {/* 오른쪽 AI Chat 창. 닫으면 경계선도 같이 사라진다 */}
                  {layout.isSecondarySideBarVisible && (
                    <>
                      <Sash
                        orientation="vertical"
                        size={secondarySideBarWidth.size}
                        growDirection={-1}
                        onResize={secondarySideBarWidth.resize}
                      />
                      <AiChatToolWindow workbench={workbench} />
                    </>
                  )}
                </div>
                {layout.isPanelVisible && (
                  <>
                    {/* 터미널을 크게 키웠으면 끌 경계가 없다 */}
                    {!maximizedTerminal.isMaximized && (
                      <Sash
                        orientation="horizontal"
                        size={panelHeight.size}
                        growDirection={-1}
                        onResize={panelHeight.resize}
                      />
                    )}
                    {openPanelTool === 'find' && (
                      <FindToolWindow
                        height={panelHeight.size}
                        newsCategories={workbench.news.categories}
                        input={workbench.searchViewInput}
                        onInputChange={workbench.setSearchViewInput}
                        onSelectMatch={workbench.revealSearchMatch}
                        onHide={layout.togglePanel}
                      />
                    )}
                    {openPanelTool === 'run' && (
                      <RunToolWindow
                        height={panelHeight.size}
                        fontSize={workbench.fontSize}
                        configuration={runConfiguration}
                        runProcess={runProcess}
                        onHide={layout.togglePanel}
                      />
                    )}
                    {openPanelTool === 'services' && (
                      <ServicesToolWindow
                        height={panelHeight.size}
                        onOpenCommunity={workbench.openCommunityList}
                        onHide={layout.togglePanel}
                      />
                    )}
                    {/* [React] key: 폴더 구조 테마가 바뀌면 터미널을 새로 연다. 지금 폴더(cd)가 새 테마에는 없을 수 있어서다 */}
                    <TerminalToolWindow
                      key={workbench.folderStructureTheme}
                      workbench={workbench}
                      isHidden={openPanelTool !== 'terminal'}
                      isMaximized={maximizedTerminal.isMaximized}
                      onToggleMaximized={maximizedTerminal.toggleMaximized}
                      shouldFocus={terminalFocus.shouldFocus}
                      onFocused={terminalFocus.handleFocused}
                    />
                  </>
                )}
              </div>
              <ToolStripe
                label="Right tool windows"
                topButtons={[
                  {
                    icon: 'notifications',
                    label: 'Notifications',
                    onClick: notification.showNotReady,
                  },
                  {
                    icon: 'toolWindowAskAI',
                    label: 'AI Chat',
                    isOpen: layout.isSecondarySideBarVisible,
                    onClick: layout.toggleSecondarySideBar,
                    // 창이 열려 있으면 탭마다 배지가 보이므로 여기에는 닫혀 있을 때만 보인다
                    badgeCount: layout.isSecondarySideBarVisible
                      ? 0
                      : workbench.unreadChatCount +
                        workbench.unreadFriendChatCount,
                  },
                  { icon: 'dataTables', label: 'Database' },
                  { icon: 'dependencies', label: 'Dependencies' },
                ]}
                bottomButtons={[]}
              />
            </div>
            <IdeStatusBar workbench={workbench} />
            {/* [React] 전체 검색을 열었을 때만 그린다 */}
            {layout.isCommandPaletteOpen && (
              <SearchEverywhere workbench={workbench} />
            )}
            {/* [React] 로그인 또는 회원가입 단계가 있을 때만 창을 그린다 */}
            {signInFlow.step && (
              <StepDialog
                step={signInFlow.step}
                isBusy={signInFlow.isBusy}
                onClose={signInFlow.close}
              />
            )}
            {signUpFlow.step && (
              <StepDialog
                step={signUpFlow.step}
                isBusy={signUpFlow.isBusy}
                onClose={signUpFlow.close}
              />
            )}
            {/* [React] 설정이나 마이페이지를 열었을 때만 Settings 창을 그린다 */}
            {workbench.openModal && (
              <SettingsDialog
                workbench={workbench}
                openModal={workbench.openModal}
              />
            )}
            {/* 게임 탭에서 작은 창으로 띄운 게임. 다른 파일을 보면서 할 수 있다 */}
            {workbench.gameWindow && (
              <div className={styles.gameWindow}>
                <GameWindow
                  gameWindow={workbench.gameWindow}
                  onClose={() => workbench.setGameWindow(undefined)}
                />
              </div>
            )}
            {/* 메뉴 Run이나 Help → About을 고르면 뜨는 서비스 소개 창 */}
            {workbench.isServiceIntroOpen && (
              <ServiceIntroDialog
                screen="IDE처럼 보이는 화면"
                onClose={() => workbench.setIsServiceIntroOpen(false)}
              />
            )}
            {/* Help 메뉴의 단축키 안내 창과 문의하기 창 */}
            {workbench.isShortcutsOpen && (
              <ShortcutsDialog
                ideMode="intellij"
                onClose={() => workbench.setIsShortcutsOpen(false)}
              />
            )}
            {workbench.isContactOpen && (
              <ContactDialog
                onClose={() => workbench.setIsContactOpen(false)}
              />
            )}
            {/* 오른쪽 아래 알림들. 여러 개면 위로 쌓인다 */}
            <div className={styles.notifications}>
              {/* 오목 초대 알림 */}
              <OmokInviteToasts onOpenOmok={workbench.openOmok} />
              {/* [React] 알림이 있을 때만 그린다. 몇 초 뒤 저절로 사라진다 */}
              {notification.notification && (
                <NotificationBalloon
                  notification={notification.notification}
                  onClose={notification.close}
                />
              )}
            </div>
          </div>
        </WorkspaceLayoutContext.Provider>
      </MaterialIconsContext.Provider>
    </PlatformContext.Provider>
  )
}
