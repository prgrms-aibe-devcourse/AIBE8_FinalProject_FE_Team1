import { useState, type MouseEvent, type ReactNode } from 'react'
import { createAccountMenuItems } from './accountMenu'
import { ContextMenu, type ContextMenuItem } from './ContextMenu'
import { ClaudeCodeIcon } from './icons/ClaudeCodeIcon'
import { useShortcutFormatter } from './usePlatform'
import type { WorkbenchState } from './useWorkbench'
import type { SideBarView } from './useWorkbenchLayout'
import { SalaryStatus } from './SalaryStatus'
import styles from './ActivityBar.module.css'

type ActivityBarProps = {
  workbench: WorkbenchState
}

// 열린 아래쪽 메뉴(계정·톱니바퀴)와 위치. 버튼 오른쪽에 붙여 아래쪽 끝을 버튼에 맞춘다
type BottomMenu = { name: 'accounts' | 'manage'; x: number; y: number }

type ViewItem = {
  view: SideBarView
  icon: string
  label: string
  // 마우스를 올렸을 때 이름 옆에 보이는 단축키. 'Cmd+Shift+E'처럼 적으면 OS 모양으로 바뀐다
  shortcut?: string
}

const MAIN_VIEW_ITEMS: ViewItem[] = [
  {
    view: 'explorer',
    icon: 'files',
    label: 'Explorer',
    shortcut: 'Cmd+Shift+E',
  },
  { view: 'search', icon: 'search', label: 'Search', shortcut: 'Cmd+Shift+F' },
  {
    view: 'source-control',
    icon: 'source-control',
    label: 'Source Control',
    shortcut: 'Ctrl+Shift+G',
  },
  {
    view: 'run-debug',
    icon: 'debug-alt',
    label: 'Run and Debug',
    shortcut: 'Cmd+Shift+D',
  },
  {
    view: 'extensions',
    icon: 'extensions',
    label: 'Extensions',
    shortcut: 'Cmd+Shift+X',
  },
]

const CONTAINERS_ITEM: ViewItem = {
  view: 'containers',
  icon: 'package',
  label: 'Containers',
}

export function ActivityBar({ workbench }: ActivityBarProps) {
  const { layout } = workbench
  // 사이드바를 닫으면 어느 아이콘도 켜지지 않는다
  const activeView = layout.isSideBarVisible ? layout.activeView : undefined
  const dirtyFileCount = workbench.dirtyFiles.dirtyPaths.size
  const [openMenu, setOpenMenu] = useState<BottomMenu>()

  // 같은 버튼을 다시 누르면 닫고, 아니면 그 버튼의 메뉴를 연다
  const toggleMenu = (
    name: BottomMenu['name'],
    event: MouseEvent<HTMLButtonElement>,
  ) => {
    // 이 클릭이 메뉴의 '밖을 누르면 닫기'로 이어지지 않게 막는다
    event.stopPropagation()
    if (openMenu?.name === name) {
      setOpenMenu(undefined)
      return
    }
    const buttonRect = event.currentTarget.getBoundingClientRect()
    setOpenMenu({ name, x: buttonRect.right, y: buttonRect.bottom })
  }
  // 단축키를 지금 OS 모양(⇧⌘E / Ctrl+Shift+E)으로 바꿔 주는 함수
  const shortcut = useShortcutFormatter()
  // VSCode의 DirtyFilesIndicator처럼 저장 안 한 파일이 있을 때만 탐색기에 숫자를 띄운다
  const toBadge = (view: SideBarView) =>
    view === 'explorer' && dirtyFileCount > 0 ? dirtyFileCount : undefined
  // 마우스를 올렸을 때 보이는 이름. 예) 'Explorer (⇧⌘E)', 저장 안 한 파일이 있으면 뒤에 개수를 붙인다
  const toLabel = (item: ViewItem) => {
    const name =
      item.shortcut === undefined
        ? item.label
        : `${item.label} (${shortcut(item.shortcut)})`
    return toBadge(item.view) === undefined
      ? name
      : `${name} - ${dirtyFileCount} unsaved file${dirtyFileCount > 1 ? 's' : ''}`
  }

  const renderViewItem = (item: ViewItem) => (
    <ActivityItem
      key={item.view}
      label={toLabel(item)}
      isActive={item.view === activeView}
      badgeCount={toBadge(item.view)}
      onClick={() => workbench.selectSideBarView(item.view)}
    >
      <i className={`codicon codicon-${item.icon}`} />
    </ActivityItem>
  )

  return (
    <nav className={styles.activityBar}>
      <div className={styles.items}>
        {MAIN_VIEW_ITEMS.map(renderViewItem)}
        <ActivityItem
          label="Claude Code"
          isActive={false}
          onClick={workbench.toggleClaudeCode}
        >
          <span className={styles.claudeCodeIcon}>
            <ClaudeCodeIcon size={22} />
          </span>
        </ActivityItem>
        {renderViewItem(CONTAINERS_ITEM)}
        <SalaryStatus
          authState={workbench.auth.authState}
          className={styles.item}
        />
      </div>
      <div className={styles.items}>
        <ActivityItem
          label="Accounts"
          isActive={openMenu?.name === 'accounts'}
          onClick={(event) => toggleMenu('accounts', event)}
        >
          <i className="codicon codicon-account" />
        </ActivityItem>
        <ActivityItem
          label="Manage"
          isActive={openMenu?.name === 'manage'}
          onClick={(event) => toggleMenu('manage', event)}
        >
          <i className="codicon codicon-settings-gear" />
        </ActivityItem>
      </div>
      {openMenu && (
        <ContextMenu
          x={openMenu.x}
          y={openMenu.y}
          opensUpward
          items={
            openMenu.name === 'accounts'
              ? createAccountMenuItems(workbench)
              : createManageMenuItems(shortcut, workbench)
          }
          onClose={() => setOpenMenu(undefined)}
        />
      )}
    </nav>
  )
}

type ActivityItemProps = {
  label: string
  isActive: boolean
  badgeCount?: number
  onClick?: (event: MouseEvent<HTMLButtonElement>) => void
  children: ReactNode
}

function ActivityItem({
  label,
  isActive,
  badgeCount,
  onClick,
  children,
}: ActivityItemProps) {
  return (
    <button
      type="button"
      className={isActive ? styles.activeItem : styles.item}
      title={label}
      aria-label={label}
      onClick={onClick}
    >
      {children}
      {badgeCount !== undefined && (
        <span className={styles.badge}>{badgeCount}</span>
      )}
    </button>
  )
}

// 톱니바퀴 메뉴 (와이어프레임 P-06 비로그인 / P-07 로그인). Themes는 메뉴에서 바로 바꾸지 않고 설정 탭의 Appearance로 보낸다.
// 위쪽(Command Palette·Settings·Themes)은 같고, 맨 아래만 로그인 상태에 따라 바뀐다
// - 비로그인: Sign In · Sign Up
// - 로그인: Friends · Sign Out (Friends는 마이페이지의 Friends 목차를 연다)
function createManageMenuItems(
  shortcut: (keys: string) => string,
  workbench: WorkbenchState,
): ContextMenuItem[] {
  const { layout, auth, signInFlow, signUpFlow } = workbench
  const openAppearance = () => workbench.openSettings('Appearance')
  return [
    {
      label: 'Command Palette...',
      shortcut: shortcut('Cmd+Shift+P'),
      onSelect: layout.openCommandPalette,
    },
    'separator',
    {
      label: 'Settings',
      shortcut: shortcut('Cmd+,'),
      onSelect: () => workbench.openSettings(),
    },
    {
      label: 'Themes',
      submenu: [
        {
          label: 'Color Theme',
          shortcut: shortcut('Cmd+K Cmd+T'),
          onSelect: openAppearance,
        },
        { label: 'Folder Structure Theme', onSelect: openAppearance },
        { label: 'File Icon Theme', onSelect: openAppearance },
      ],
    },
    'separator',
    // [React] ...(조건 ? 배열A : 배열B): 로그인 상태에 맞는 항목 두 개를 목록 끝에 펼쳐 넣는다
    ...(workbench.member
      ? [
          {
            label: 'Friends',
            onSelect: () => workbench.openMyPage('Friends'),
          },
          { label: 'Sign Out', onSelect: () => void auth.signOut() },
        ]
      : [
          { label: 'Sign In', onSelect: () => signInFlow.open() },
          { label: 'Sign Up', onSelect: signUpFlow.open },
        ]),
  ]
}
