import { useState, type MouseEvent } from 'react'
import { createAppMenus, type AppMenuActions, type AppMenu } from './appMenus'
import { ContextMenu, type ContextMenuItem } from './ContextMenu'
import { CountBadge } from './CountBadge'
import { AppLogoIcon } from './icons/AppLogoIcon'
import { IconButton } from './IconButton'
import { usePlatform, useShortcutFormatter } from './usePlatform'
import { WORKSPACE_NAME } from './workspaceFiles'
import styles from './TitleBar.module.css'

type TitleBarProps = {
  isSideBarVisible: boolean
  isPanelVisible: boolean
  isSecondarySideBarVisible: boolean
  // Codex 탭을 보고 있지 않을 때 온 메시지 개수
  unreadChatCount: number
  onToggleSideBar: () => void
  onTogglePanel: () => void
  onToggleSecondarySideBar: () => void
  // 닫은 영역을 다시 열고 크기를 처음으로 되돌린다
  onResetLayout: () => void
  // File~Help 메뉴와 뒤로·앞으로·검색 버튼이 부를 함수들
  menuActions: AppMenuActions
}

// 지금 열려 있는 메뉴. name은 메뉴 이름(Windows) 또는 MAC_MENU_BUTTON(Mac ☰), x·y는 메뉴를 띄울 위치
type OpenMenu = {
  name: string
  x: number
  y: number
}

// Mac ☰ 버튼으로 연 메뉴를 가리키는 이름
const MAC_MENU_BUTTON = '☰'
// 오른쪽 Customize Layout 버튼으로 연 메뉴를 가리키는 이름
const LAYOUT_MENU = 'layout'

// 화면 맨 위 줄. 접속한 OS에 따라 왼쪽·오른쪽 끝 모양이 다르다
// - Mac: 왼쪽에 신호등(닫기·최소화·최대화) + ☰ 메뉴 버튼
// - Windows: 왼쪽에 앱 로고 + 메뉴바, 오른쪽 끝에 창 버튼 _ □ X
// 가운데 검색창과 오른쪽 레이아웃 버튼은 두 OS가 같다
export function TitleBar({
  isSideBarVisible,
  isPanelVisible,
  isSecondarySideBarVisible,
  unreadChatCount,
  onToggleSideBar,
  onTogglePanel,
  onToggleSecondarySideBar,
  onResetLayout,
  menuActions,
}: TitleBarProps) {
  // AI agent 창이 열려 있으면 Codex 탭에 배지가 보이므로 여는 버튼에는 닫혀 있을 때만 보인다
  const badgeCount = isSecondarySideBarVisible ? 0 : unreadChatCount
  // [React] 직접 만든 훅으로 Workbench가 정해 둔 OS를 꺼낸다 (usePlatform.ts 참고)
  const platform = usePlatform()
  const shortcut = useShortcutFormatter()
  const secondarySideBarLabel = `Toggle Secondary Side Bar (${shortcut('Cmd+Alt+B')})`
  const isMac = platform === 'mac'
  // File~Help 메뉴 내용. 단축키 표기가 OS를 따르므로 그릴 때마다 만든다
  const menus = createAppMenus(menuActions, shortcut)
  // Customize Layout 메뉴: 영역을 하나씩 열고 닫거나 처음 배치로 되돌린다
  const layoutMenuItems: ContextMenuItem[] = [
    {
      label: 'Toggle Primary Side Bar',
      shortcut: shortcut('Cmd+B'),
      onSelect: onToggleSideBar,
    },
    {
      label: 'Toggle Panel',
      shortcut: shortcut('Cmd+J'),
      onSelect: onTogglePanel,
    },
    {
      label: 'Toggle Secondary Side Bar',
      shortcut: shortcut('Cmd+Alt+B'),
      onSelect: onToggleSecondarySideBar,
    },
    'separator',
    { label: 'Reset Layout', onSelect: onResetLayout },
  ]
  // [React] useState: 지금 열린 메뉴를 기억한다. undefined면 열린 메뉴가 없다
  const [openMenu, setOpenMenu] = useState<OpenMenu>()

  // 메뉴 버튼을 누르면 → 그 버튼 바로 아래에 메뉴를 연다. 이미 열려 있으면 닫는다
  const toggleMenu = (name: string, event: MouseEvent<HTMLElement>) => {
    // 이 클릭이 window까지 올라가면 ContextMenu가 "메뉴 밖을 눌렀다"고 보고 바로 닫아 버린다
    event.stopPropagation()
    if (openMenu?.name === name) {
      setOpenMenu(undefined)
      return
    }
    // 누른 버튼의 화면 위치. 메뉴의 왼쪽 위를 버튼의 왼쪽 아래에 맞춘다
    const buttonRect = event.currentTarget.getBoundingClientRect()
    // Customize Layout은 화면 오른쪽 끝에 있어서 메뉴의 오른쪽 끝을 버튼에 맞춘다
    const x = name === LAYOUT_MENU ? buttonRect.right : buttonRect.left
    setOpenMenu({ name, x, y: buttonRect.bottom })
  }

  // Windows: 메뉴가 하나 열려 있을 때 다른 메뉴 이름에 마우스를 올리면 그 메뉴로 바꿔 연다 (VSCode와 같음)
  const switchMenu = (name: string, event: MouseEvent<HTMLElement>) => {
    if (openMenu === undefined || openMenu.name === name) {
      return
    }
    const buttonRect = event.currentTarget.getBoundingClientRect()
    setOpenMenu({ name, x: buttonRect.left, y: buttonRect.bottom })
  }

  return (
    // Windows는 창 버튼이 오른쪽 끝에 딱 붙어야 해서 오른쪽 여백을 없앤 스타일을 쓴다
    <header className={isMac ? styles.titleBar : styles.windowsTitleBar}>
      <div className={styles.left}>
        {/* [React] 조건 ? A : B — 조건이 true면 A, false면 B를 그린다 */}
        {isMac ? (
          <MacLeftControls
            onClickMenuButton={(event) => toggleMenu(MAC_MENU_BUTTON, event)}
          />
        ) : (
          <WindowsMenuBar
            menus={menus}
            openMenuName={openMenu?.name}
            onClickMenu={toggleMenu}
            onHoverMenu={switchMenu}
          />
        )}
      </div>

      <div className={styles.center}>
        <IconButton
          icon="arrow-left"
          label="Go Back"
          isDisabled={!menuActions.onGoBack}
          onClick={menuActions.onGoBack}
        />
        <IconButton
          icon="arrow-right"
          label="Go Forward"
          isDisabled={!menuActions.onGoForward}
          onClick={menuActions.onGoForward}
        />
        <button
          type="button"
          className={styles.commandCenter}
          title={`Search news (${shortcut('Cmd+P')})`}
          onClick={menuActions.onOpenCommandPalette}
        >
          <i className="codicon codicon-search" />
          <span>{WORKSPACE_NAME}</span>
        </button>
      </div>

      <div className={styles.right}>
        <IconButton
          icon="layout"
          label="Customize Layout..."
          onClick={(event) => toggleMenu(LAYOUT_MENU, event)}
        />
        <IconButton
          icon={
            isSideBarVisible ? 'layout-sidebar-left' : 'layout-sidebar-left-off'
          }
          label={`Toggle Primary Side Bar (${shortcut('Cmd+B')})`}
          onClick={onToggleSideBar}
        />
        <IconButton
          icon={isPanelVisible ? 'layout-panel' : 'layout-panel-off'}
          label={`Toggle Panel (${shortcut('Cmd+J')})`}
          onClick={onTogglePanel}
        />
        <IconButton
          icon={
            <span className={styles.badgedIcon}>
              <i
                className={`codicon codicon-${
                  isSecondarySideBarVisible
                    ? 'layout-sidebar-right'
                    : 'layout-sidebar-right-off'
                }`}
              />
              <CountBadge count={badgeCount} />
            </span>
          }
          label={
            badgeCount === 0
              ? secondarySideBarLabel
              : `${secondarySideBarLabel} - ${badgeCount} new message${badgeCount > 1 ? 's' : ''}`
          }
          onClick={onToggleSecondarySideBar}
        />
        {/* [React] 조건 && <컴포넌트> — 조건이 true일 때만 그린다. Mac에는 창 버튼이 오른쪽에 없다 */}
        {!isMac && <WindowsWindowControls />}
      </div>

      {/* 열린 메뉴가 있을 때만 그린다 */}
      {openMenu && (
        <ContextMenu
          x={openMenu.x}
          y={openMenu.y}
          alignsRight={openMenu.name === LAYOUT_MENU}
          items={
            openMenu.name === LAYOUT_MENU
              ? layoutMenuItems
              : toMenuItems(menus, openMenu.name)
          }
          onClose={() => setOpenMenu(undefined)}
        />
      )}
    </header>
  )
}

// Mac 왼쪽 끝: 빨강(닫기)·노랑(최소화)·초록(최대화) 신호등과 ☰ 메뉴 버튼.
// 웹 페이지라 실제로 창을 닫거나 줄일 수 없어서 모양만 보여준다
// Mac ☰는 메뉴 이름 목록(File~Help)을 보여주고, 이름에 마우스를 올리면 옆으로 그 메뉴가 열린다.
// Windows는 누른 메뉴 하나의 항목만 보여준다
function toMenuItems(menus: AppMenu[], openMenuName: string) {
  if (openMenuName === MAC_MENU_BUTTON) {
    return menus.map((menu) => ({ label: menu.name, submenu: menu.items }))
  }
  return menus.find((menu) => menu.name === openMenuName)?.items ?? []
}

function MacLeftControls({
  onClickMenuButton,
}: {
  onClickMenuButton: (event: MouseEvent<HTMLElement>) => void
}) {
  return (
    // [React] <>...</>(Fragment): 감싸는 태그 없이 여러 요소를 한 번에 돌려줄 때 쓴다
    <>
      <span className={styles.trafficLights} aria-hidden="true">
        <span className={styles.closeLight} />
        <span className={styles.minimizeLight} />
        <span className={styles.maximizeLight} />
      </span>
      <IconButton
        icon="menu"
        label="Application Menu"
        onClick={onClickMenuButton}
      />
    </>
  )
}

// Windows 왼쪽 끝: 앱 로고와 File·Edit… 메뉴 이름
type WindowsMenuBarProps = {
  menus: AppMenu[]
  // 지금 열린 메뉴 이름. 그 메뉴 이름은 눌린 것처럼 배경을 칠한다
  openMenuName: string | undefined
  onClickMenu: (name: string, event: MouseEvent<HTMLElement>) => void
  onHoverMenu: (name: string, event: MouseEvent<HTMLElement>) => void
}

function WindowsMenuBar({
  menus,
  openMenuName,
  onClickMenu,
  onHoverMenu,
}: WindowsMenuBarProps) {
  return (
    <>
      <span className={styles.appLogo}>
        <AppLogoIcon />
      </span>
      <nav className={styles.menuBar}>
        {/* [React] 배열.map: 배열 항목마다 버튼을 하나씩 만든다. key는 React가 항목을 구분하는 이름 */}
        {menus.map((menu) => (
          <button
            key={menu.name}
            type="button"
            className={
              menu.name === openMenuName ? styles.openMenuItem : styles.menuItem
            }
            onClick={(event) => onClickMenu(menu.name, event)}
            onMouseEnter={(event) => onHoverMenu(menu.name, event)}
          >
            {menu.name}
          </button>
        ))}
      </nav>
    </>
  )
}

// Windows 오른쪽 끝: 최소화 _ / 최대화 □ / 닫기 X. Mac 신호등처럼 모양만 보여준다
function WindowsWindowControls() {
  return (
    <span className={styles.windowControls} aria-hidden="true">
      <span className={styles.windowControl}>
        <i className="codicon codicon-chrome-minimize" />
      </span>
      <span className={styles.windowControl}>
        <i className="codicon codicon-chrome-maximize" />
      </span>
      <span className={styles.windowCloseControl}>
        <i className="codicon codicon-chrome-close" />
      </span>
    </span>
  )
}
