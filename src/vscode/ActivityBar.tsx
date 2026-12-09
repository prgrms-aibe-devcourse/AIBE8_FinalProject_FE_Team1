import { useState, type MouseEvent, type ReactNode } from 'react'
import { ContextMenu, type ContextMenuItem } from './ContextMenu'
import { ClaudeCodeIcon } from './icons/ClaudeCodeIcon'
import { useShortcutFormatter } from './usePlatform'
import type { SideBarView } from './useWorkbenchLayout'
import styles from './ActivityBar.module.css'

type ActivityBarProps = {
  activeView: SideBarView | undefined
  onSelectView: (view: SideBarView) => void
  dirtyFileCount: number
  onOpenClaudeCode: () => void
  onOpenCommandPalette: () => void
  // 설정 탭 열기. section을 주면 그 목차를 보여 준다 (Themes 하위 메뉴)
  onOpenSettings: (section?: 'Appearance') => void
}

// 톱니바퀴(Manage) 메뉴의 위치. 버튼 오른쪽에 붙여 아래쪽 끝을 버튼에 맞춘다
type ManageMenuPosition = { x: number; y: number }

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

export function ActivityBar({
  activeView,
  onSelectView,
  dirtyFileCount,
  onOpenClaudeCode,
  onOpenCommandPalette,
  onOpenSettings,
}: ActivityBarProps) {
  const [manageMenu, setManageMenu] = useState<ManageMenuPosition>()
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
      onClick={() => onSelectView(item.view)}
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
          onClick={onOpenClaudeCode}
        >
          <span className={styles.claudeCodeIcon}>
            <ClaudeCodeIcon size={22} />
          </span>
        </ActivityItem>
        {renderViewItem(CONTAINERS_ITEM)}
      </div>
      <div className={styles.items}>
        <ActivityItem label="Accounts" isActive={false}>
          <i className="codicon codicon-account" />
        </ActivityItem>
        <ActivityItem
          label="Manage"
          isActive={manageMenu !== undefined}
          onClick={(event) => {
            // 이 클릭이 메뉴의 '밖을 누르면 닫기'로 이어지지 않게 막는다
            event.stopPropagation()
            if (manageMenu !== undefined) {
              setManageMenu(undefined)
              return
            }
            const buttonRect = event.currentTarget.getBoundingClientRect()
            setManageMenu({ x: buttonRect.right, y: buttonRect.bottom })
          }}
        >
          <i className="codicon codicon-settings-gear" />
        </ActivityItem>
      </div>
      {manageMenu && (
        <ContextMenu
          x={manageMenu.x}
          y={manageMenu.y}
          opensUpward
          items={getManageMenuItems(shortcut, {
            onOpenCommandPalette,
            onOpenSettings,
          })}
          onClose={() => setManageMenu(undefined)}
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

// 톱니바퀴 메뉴 (와이어프레임 P-06 비로그인). Themes는 메뉴에서 바로 바꾸지 않고 설정 탭의 Appearance로 보낸다.
// Sign In·Sign Up은 로그인 선택창(#73)이 생기면 연결한다
function getManageMenuItems(
  shortcut: (keys: string) => string,
  actions: Pick<ActivityBarProps, 'onOpenCommandPalette' | 'onOpenSettings'>,
): ContextMenuItem[] {
  const openAppearance = () => actions.onOpenSettings('Appearance')
  return [
    {
      label: 'Command Palette...',
      shortcut: shortcut('Cmd+Shift+P'),
      onSelect: actions.onOpenCommandPalette,
    },
    'separator',
    {
      label: 'Settings',
      shortcut: shortcut('Cmd+,'),
      onSelect: () => actions.onOpenSettings(),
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
    { label: 'Sign In' },
    { label: 'Sign Up' },
  ]
}
