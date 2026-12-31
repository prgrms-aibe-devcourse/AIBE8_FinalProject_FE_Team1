import { PlatformContext } from './usePlatform'
import { ActivityBar } from './ActivityBar'
import { CommandPalette } from './CommandPalette'
import { EditorArea } from './EditorArea'
import { ModalEditor } from './ModalEditor'
import { MyPage } from './MyPage'
import { toSettingsValues } from './settingItems'
import { SettingsPage } from './SettingsPage'
import { useColorTheme } from './useColorTheme'
import { MaterialIconsContext } from './useIconTheme'
import { ExplorerView } from './ExplorerView'
import { ExtensionsView } from './ExtensionsView'
import { ContainersView } from './ContainersView'
import { GameWindow } from './GameWindow'
import { Panel } from './Panel'
import { Sash } from './Sash'
import { QuickInput } from './QuickInput'
import { ServiceIntroDialog } from './ServiceIntroDialog'
import { ShortcutsDialog } from './ShortcutsDialog'
import { ContactDialog } from './ContactDialog'
import { SecondarySideBar } from './SecondarySideBar'
import { SideBar } from './SideBar'
import { SearchView } from './SearchView'
import { StatusBar } from './StatusBar'
import { TitleBar } from './TitleBar'
import { toWebTabId } from './useEditorTabs'
import { NotificationToast } from './NotificationToast'
import { OmokInviteToasts } from './OmokInviteToasts'
import { WorkspaceLayoutContext } from './workspaceLayout'
import type { WorkbenchState } from './useWorkbench'
import styles from './Workbench.module.css'

type WorkbenchProps = {
  // App이 useWorkbench()로 만든 상태와 동작
  workbench: WorkbenchState
}

// VSCode 화면 전체 배치. 상태와 동작은 useWorkbench가 맡고 여기서는 그리기만 한다
export function Workbench({ workbench }: WorkbenchProps) {
  const {
    news,
    hasNewsLoadError,
    layout,
    sideBarWidth,
    panelHeight,
    isPanelMaximized,
    secondarySideBarWidth,
    unreadChatCount,
    unreadFriendChatCount,
    workspaceLayout,
    terminalFileSystem,
    editorTabs,
    cursorPosition,
    searchViewInput,
    setSearchViewInput,
    openFileFromPalette,
    revealSearchMatch,
    auth,
    member,
    signInFlow,
    signUpFlow,
    notification,
    openModal,
    closeModal,
    gameWindow,
    setGameWindow,
    openOmok,
    isServiceIntroOpen,
    setIsServiceIntroOpen,
    isShortcutsOpen,
    setIsShortcutsOpen,
    isContactOpen,
    setIsContactOpen,
    menuActions,
    platform,
    colorTheme,
    materialIcons,
    revealMode,
    toggleRevealMode,
    folderStructureTheme,
  } = workbench
  // 화면 색을 바꾸고 터미널 색을 돌려준다 (useColorTheme.ts)
  const terminalColors = useColorTheme(colorTheme)

  return (
    // [React] Provider로 감싼 안쪽 컴포넌트는 모두 usePlatform()으로 platform 값을 꺼내 쓸 수 있다
    <PlatformContext.Provider value={platform}>
      {/* [React] Provider 안쪽의 FileIcon·FolderIcon이 useMaterialIcons()로 이 값을 꺼낸다 */}
      <MaterialIconsContext.Provider value={materialIcons}>
        {/* [React] Provider 안쪽의 탐색기·탭·에디터·검색이 useWorkspaceLayout()으로 파일 배치를 꺼낸다 */}
        <WorkspaceLayoutContext.Provider value={workspaceLayout}>
          <div className={styles.workbench}>
            <TitleBar
              isSideBarVisible={layout.isSideBarVisible}
              isPanelVisible={layout.isPanelVisible}
              isSecondarySideBarVisible={layout.isSecondarySideBarVisible}
              unreadChatCount={unreadChatCount + unreadFriendChatCount}
              onToggleSideBar={layout.toggleSideBar}
              onTogglePanel={layout.togglePanel}
              onToggleSecondarySideBar={layout.toggleSecondarySideBar}
              onResetLayout={workbench.resetLayout}
              menuActions={menuActions}
            />
            <div className={styles.main}>
              <ActivityBar workbench={workbench} />
              {/* [React] 조건 && <컴포넌트>: 조건이 true일 때만 그린다. 사이드바를 닫으면 경계선도 같이 사라진다 */}
              {/* [React] <>...</>(Fragment): 감싸는 태그 없이 여러 요소를 한 번에 돌려줄 때 쓴다 */}
              {layout.isSideBarVisible && (
                <>
                  <SideBar
                    width={sideBarWidth.size}
                    activeView={layout.activeView}
                    explorer={
                      <ExplorerView
                        // [React] key: 테마가 바뀌면 탐색기를 새로 만들어, 펼친 폴더를 새 테마의 처음 상태로 되돌린다
                        key={folderStructureTheme}
                        workbench={workbench}
                      />
                    }
                    search={
                      <SearchView
                        newsCategories={news.categories}
                        input={searchViewInput}
                        onInputChange={setSearchViewInput}
                        onSelectMatch={revealSearchMatch}
                        onNotReady={notification.showNotReady}
                      />
                    }
                    extensions={
                      <ExtensionsView
                        onOpenGame={(page) =>
                          editorTabs.openTab(toWebTabId(page))
                        }
                      />
                    }
                    containers={
                      <ContainersView
                        onOpenCommunity={workbench.openCommunityList}
                      />
                    }
                    onInitializeRepository={() =>
                      notification.show(
                        "Git not found. Install it or configure it using the 'git.path' setting.",
                      )
                    }
                    onRunAndDebug={menuActions.onRun}
                  />
                  {/* 사이드바 | 에디터 경계. 오른쪽으로 끌면 사이드바가 넓어진다 */}
                  <Sash
                    orientation="vertical"
                    size={sideBarWidth.size}
                    growDirection={1}
                    onResize={sideBarWidth.resize}
                  />
                </>
              )}
              <div className={styles.center}>
                <EditorArea workbench={workbench} />
                {layout.isPanelVisible && (
                  <>
                    {/* 에디터 / 터미널 경계. 아래로 끌면 터미널이 낮아진다. 터미널을 크게 키웠으면 끌 경계가 없다 */}
                    {!isPanelMaximized && (
                      <Sash
                        orientation="horizontal"
                        size={panelHeight.size}
                        growDirection={-1}
                        onResize={panelHeight.resize}
                      />
                    )}
                    <Panel
                      // [React] key: 테마가 바뀌면 터미널을 새로 연다. 지금 폴더(cd)가 새 테마에는 없을 수 있어서다
                      key={folderStructureTheme}
                      handleRef={workbench.panelHandleRef}
                      isMaximized={isPanelMaximized}
                      onToggleMaximized={workbench.togglePanelMaximized}
                      height={panelHeight.size}
                      newsCategories={news.categories}
                      fileSystem={terminalFileSystem}
                      terminalColors={terminalColors}
                      onClose={layout.togglePanel}
                    />
                  </>
                )}
              </div>
              {layout.isSecondarySideBarVisible && (
                <>
                  {/* 에디터 | AI agent 창 경계. 오른쪽으로 끌면 AI agent 창이 좁아진다 */}
                  <Sash
                    orientation="vertical"
                    size={secondarySideBarWidth.size}
                    growDirection={-1}
                    onResize={secondarySideBarWidth.resize}
                  />
                  <SecondarySideBar workbench={workbench} />
                </>
              )}
            </div>
            {layout.isCommandPaletteOpen && (
              <CommandPalette
                newsCategories={news.categories}
                onOpenFile={openFileFromPalette}
                onOpenFileKeepingPalette={editorTabs.openTab}
                onSelectMatch={revealSearchMatch}
                onClose={layout.closeCommandPalette}
              />
            )}
            {/* 로그인·회원가입 선택창. 한 번에 하나만 열린다 */}
            {signInFlow.step && (
              <QuickInput
                step={signInFlow.step}
                isBusy={signInFlow.isBusy}
                onClose={signInFlow.close}
              />
            )}
            {signUpFlow.step && (
              <QuickInput
                step={signUpFlow.step}
                isBusy={signUpFlow.isBusy}
                onClose={signUpFlow.close}
              />
            )}
            {/* [React] isServiceIntroOpen이 true일 때만 서비스 소개 창을 그린다 */}
            {/* [React] 열린 모달 종류에 맞춰 설정 또는 마이페이지 모달 하나만 그린다 */}
            {openModal?.kind === 'settings' && (
              <ModalEditor
                icon="settings-gear"
                title="Settings"
                onClose={closeModal}
              >
                {/* [React] key: 다른 목차로 다시 열면(⌘, → Themes) 설정 화면을 그 목차로 새로 그린다 */}
                <SettingsPage
                  key={openModal.section}
                  initialSection={openModal.section}
                  settings={toSettingsValues(workbench)}
                />
              </ModalEditor>
            )}
            {openModal?.kind === 'myPage' && (
              <ModalEditor icon="account" title="My Page" onClose={closeModal}>
                <MyPage
                  member={member}
                  initialSection={openModal.section}
                  onNicknameChange={auth.changeNickname}
                  onPasswordChange={workbench.changePassword}
                  onWithdraw={auth.withdraw}
                />
              </ModalEditor>
            )}
            {/* [React] 창 정보가 있을 때만 작은 창을 그린다. 닫으면 창 정보를 비운다 */}
            {gameWindow && (
              <GameWindow
                gameWindow={gameWindow}
                onClose={() => setGameWindow(undefined)}
              />
            )}
            {isServiceIntroOpen && (
              <ServiceIntroDialog
                onClose={() => setIsServiceIntroOpen(false)}
              />
            )}
            {isShortcutsOpen && (
              <ShortcutsDialog
                ideMode="vscode"
                onClose={() => setIsShortcutsOpen(false)}
              />
            )}
            {isContactOpen && (
              <ContactDialog onClose={() => setIsContactOpen(false)} />
            )}
            {/* 오른쪽 아래 알림들. 여러 개면 위로 쌓인다 */}
            <div className={styles.notifications}>
              {/* 오목 초대 알림 */}
              <OmokInviteToasts onOpenOmok={openOmok} />
              {/* [React] 알림이 있을 때만 그린다. 몇 초 뒤 또는 X를 누르면 사라진다 */}
              {notification.notification && (
                <NotificationToast
                  notification={notification.notification}
                  onClose={notification.close}
                />
              )}
            </div>
            <StatusBar
              activeTabId={editorTabs.activeTabId}
              cursorPosition={cursorPosition}
              hasNewsLoadError={hasNewsLoadError}
              revealMode={revealMode}
              onToggleRevealMode={toggleRevealMode}
              onNotReady={notification.showNotReady}
            />
          </div>
        </WorkspaceLayoutContext.Provider>
      </MaterialIconsContext.Provider>
    </PlatformContext.Provider>
  )
}
