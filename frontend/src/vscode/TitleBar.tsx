import { AppLogoIcon } from './icons/AppLogoIcon'
import { IconButton } from './IconButton'
import { usePlatform, useShortcutFormatter } from './usePlatform'
import styles from './TitleBar.module.css'

type TitleBarProps = {
  isSideBarVisible: boolean
  isPanelVisible: boolean
  isSecondarySideBarVisible: boolean
  onToggleSideBar: () => void
  onTogglePanel: () => void
  onToggleSecondarySideBar: () => void
  onOpenCommandPalette: () => void
}

const WORKSPACE_NAME = 'news'

// VSCode 메뉴 이름. Mac은 ☰ 안에, Windows는 타이틀바에 펼쳐 보인다. 메뉴를 여는 동작은 #50에서 만든다
const MENU_NAMES = [
  'File',
  'Edit',
  'Selection',
  'View',
  'Go',
  'Run',
  'Terminal',
  'Help',
]

// 화면 맨 위 줄. 접속한 OS에 따라 왼쪽·오른쪽 끝 모양이 다르다
// - Mac: 왼쪽에 신호등(닫기·최소화·최대화) + ☰ 메뉴 버튼
// - Windows: 왼쪽에 앱 로고 + 메뉴바, 오른쪽 끝에 창 버튼 _ □ X
// 가운데 검색창과 오른쪽 레이아웃 버튼은 두 OS가 같다
export function TitleBar({
  isSideBarVisible,
  isPanelVisible,
  isSecondarySideBarVisible,
  onToggleSideBar,
  onTogglePanel,
  onToggleSecondarySideBar,
  onOpenCommandPalette,
}: TitleBarProps) {
  // [React] 직접 만든 훅으로 Workbench가 정해 둔 OS를 꺼낸다 (usePlatform.ts 참고)
  const platform = usePlatform()
  const shortcut = useShortcutFormatter()
  const isMac = platform === 'mac'

  return (
    // Windows는 창 버튼이 오른쪽 끝에 딱 붙어야 해서 오른쪽 여백을 없앤 스타일을 쓴다
    <header className={isMac ? styles.titleBar : styles.windowsTitleBar}>
      <div className={styles.left}>
        {/* [React] 조건 ? A : B — 조건이 true면 A, false면 B를 그린다 */}
        {isMac ? <MacLeftControls /> : <WindowsMenuBar />}
      </div>

      <div className={styles.center}>
        <IconButton icon="arrow-left" label="Go Back" />
        <IconButton icon="arrow-right" label="Go Forward" />
        <button
          type="button"
          className={styles.commandCenter}
          title={`Search news (${shortcut('Cmd+P')})`}
          onClick={onOpenCommandPalette}
        >
          <i className="codicon codicon-search" />
          <span>{WORKSPACE_NAME}</span>
        </button>
      </div>

      <div className={styles.right}>
        <IconButton icon="layout" label="Customize Layout..." />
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
            isSecondarySideBarVisible
              ? 'layout-sidebar-right'
              : 'layout-sidebar-right-off'
          }
          label={`Toggle Secondary Side Bar (${shortcut('Cmd+Alt+B')})`}
          onClick={onToggleSecondarySideBar}
        />
        {/* [React] 조건 && <컴포넌트> — 조건이 true일 때만 그린다. Mac에는 창 버튼이 오른쪽에 없다 */}
        {!isMac && <WindowsWindowControls />}
      </div>
    </header>
  )
}

// Mac 왼쪽 끝: 빨강(닫기)·노랑(최소화)·초록(최대화) 신호등과 ☰ 메뉴 버튼.
// 웹 페이지라 실제로 창을 닫거나 줄일 수 없어서 모양만 보여준다
function MacLeftControls() {
  return (
    // [React] <>...</>(Fragment): 감싸는 태그 없이 여러 요소를 한 번에 돌려줄 때 쓴다
    <>
      <span className={styles.trafficLights} aria-hidden="true">
        <span className={styles.closeLight} />
        <span className={styles.minimizeLight} />
        <span className={styles.maximizeLight} />
      </span>
      <IconButton icon="menu" label="Application Menu" />
    </>
  )
}

// Windows 왼쪽 끝: 앱 로고와 File·Edit… 메뉴 이름
function WindowsMenuBar() {
  return (
    <>
      <span className={styles.appLogo}>
        <AppLogoIcon />
      </span>
      <nav className={styles.menuBar}>
        {/* [React] 배열.map: 배열 항목마다 버튼을 하나씩 만든다. key는 React가 항목을 구분하는 이름 */}
        {MENU_NAMES.map((menuName) => (
          <button key={menuName} type="button" className={styles.menuItem}>
            {menuName}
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
