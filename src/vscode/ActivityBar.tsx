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
  onToggleClaudeCode: () => void
  onOpenCommandPalette: () => void
  // 설정 탭 열기. section을 주면 그 목차를 보여 준다 (Themes 하위 메뉴)
  onOpenSettings: (section?: 'Appearance') => void
  // 로그인 선택창 열기. 'email'이면 방법 고르기를 건너뛰고 이메일 단계부터
  onSignIn: (startStage?: 'email') => void
  // 회원가입 선택창 열기
  onSignUp: () => void
  // 구글 로그인 시작 (페이지를 떠나 구글 로그인 화면으로)
  onSignInWithGoogle: () => void
  // 로그인했는지. 계정·톱니바퀴 메뉴 항목이 이 값에 따라 바뀐다
  isSignedIn: boolean
  // 로그인한 회원의 이름과 가입 방식 (예: '개발자 (Google)'). 계정 메뉴 맨 위 줄에 보인다 (비로그인이면 undefined)
  accountName: string | undefined
  // 마이페이지 탭 열기
  onOpenMyPage: (section?: 'Friends') => void
  // 계정 메뉴 Subscribed Keywords: 키워드 파일(subscription/keywords)을 연다 (#177)
  onOpenSubscribedKeywords: () => void
  // 로그아웃
  onSignOut: () => void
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

export function ActivityBar({
  activeView,
  onSelectView,
  dirtyFileCount,
  onToggleClaudeCode,
  onOpenCommandPalette,
  onOpenSettings,
  onSignIn,
  onSignUp,
  onSignInWithGoogle,
  isSignedIn,
  accountName,
  onOpenMyPage,
  onOpenSubscribedKeywords,
  onSignOut,
}: ActivityBarProps) {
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
          onClick={onToggleClaudeCode}
        >
          <span className={styles.claudeCodeIcon}>
            <ClaudeCodeIcon size={22} />
          </span>
        </ActivityItem>
        {renderViewItem(CONTAINERS_ITEM)}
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
              ? getAccountsMenuItems({
                  onSignIn,
                  onSignUp,
                  onSignInWithGoogle,
                  accountName,
                  onOpenMyPage,
                  onOpenSubscribedKeywords,
                  onSignOut,
                })
              : getManageMenuItems(shortcut, {
                  onOpenCommandPalette,
                  onOpenSettings,
                  onOpenMyPage,
                  onSignIn,
                  onSignUp,
                  isSignedIn,
                  onSignOut,
                })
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

// 계정 메뉴 (와이어프레임 P-08)
// - 비로그인(P-08a): Sign in with Email / Google / Sign Up
// - 로그인(P-08b): VSCode Accounts 메뉴의 '계정 (GitHub) >'처럼 닉네임 줄 하나, 마우스를 올리면 하위 메뉴.
//   Subscribed Keywords는 키워드 파일을 연다 (#177). Friends(#81)는 그 화면이 생기면 연결한다
function getAccountsMenuItems(
  actions: Pick<
    ActivityBarProps,
    | 'onSignIn'
    | 'onSignUp'
    | 'onSignInWithGoogle'
    | 'accountName'
    | 'onOpenMyPage'
    | 'onOpenSubscribedKeywords'
    | 'onSignOut'
  >,
): ContextMenuItem[] {
  // 닉네임이 있으면 로그인한 상태다
  if (actions.accountName !== undefined) {
    return [
      {
        label: actions.accountName,
        submenu: [
          { label: 'My Page', onSelect: () => actions.onOpenMyPage() },
          {
            label: 'Subscribed Keywords',
            onSelect: actions.onOpenSubscribedKeywords,
          },
          {
            label: 'Friends',
            onSelect: () => actions.onOpenMyPage('Friends'),
          },
          'separator',
          { label: 'Sign Out', onSelect: actions.onSignOut },
        ],
      },
    ]
  }
  return [
    { label: 'Sign in with Email', onSelect: () => actions.onSignIn('email') },
    { label: 'Sign in with Google', onSelect: actions.onSignInWithGoogle },
    'separator',
    { label: 'Sign Up', onSelect: actions.onSignUp },
  ]
}

// 톱니바퀴 메뉴 (와이어프레임 P-06 비로그인 / P-07 로그인). Themes는 메뉴에서 바로 바꾸지 않고 설정 탭의 Appearance로 보낸다.
// 위쪽(Command Palette·Settings·Themes)은 같고, 맨 아래만 로그인 상태에 따라 바뀐다
// - 비로그인: Sign In · Sign Up
// - 로그인: Friends · Sign Out (Friends는 마이페이지의 Friends 목차를 연다)
function getManageMenuItems(
  shortcut: (keys: string) => string,
  actions: Pick<
    ActivityBarProps,
    | 'onOpenCommandPalette'
    | 'onOpenSettings'
    | 'onOpenMyPage'
    | 'onSignIn'
    | 'onSignUp'
    | 'isSignedIn'
    | 'onSignOut'
  >,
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
    // [React] ...(조건 ? 배열A : 배열B): 로그인 상태에 맞는 항목 두 개를 목록 끝에 펼쳐 넣는다
    ...(actions.isSignedIn
      ? [
          {
            label: 'Friends',
            onSelect: () => actions.onOpenMyPage('Friends'),
          },
          { label: 'Sign Out', onSelect: actions.onSignOut },
        ]
      : [
          { label: 'Sign In', onSelect: () => actions.onSignIn() },
          { label: 'Sign Up', onSelect: actions.onSignUp },
        ]),
  ]
}
