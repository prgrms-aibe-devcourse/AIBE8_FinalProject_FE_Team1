import { useState, type MouseEvent } from 'react'
import { CodexChatHistory } from './CodexChatHistory'
import { ContextMenu, type ContextMenuItem } from './ContextMenu'
import { IconButton } from './IconButton'
import styles from './CodexChatHeader.module.css'

// 열린 메뉴와 그 위치(px). x는 메뉴 오른쪽 끝, y는 메뉴 위쪽 끝이다
type OpenMenu = {
  name: 'more' | 'settings'
  x: number
  y: number
}

// 메뉴와 버튼 사이의 간격(px)
const MENU_GAP = 4

// 점 세 개 메뉴. 실제 Codex 창의 모양만 있어서 onSelect가 없다. 누르면 메뉴만 닫힌다
const MORE_MENU_ITEMS: ContextMenuItem[] = [
  { label: 'Rename' },
  'separator',
  { label: 'Share' },
  {
    label: 'Copy',
    submenu: [{ label: 'Copy as Markdown' }, { label: 'Copy session ID' }],
  },
  'separator',
  { label: 'Archive' },
]

type CodexChatHeaderProps = {
  title: string
  // Chats 처음 화면이면 true. 돌아갈 곳과 고칠 대화가 없어서 ←와 점 세 개를 그리지 않는다
  isHome: boolean
  // ←나 새 대화 아이콘을 누르면 부른다
  onOpenHome: () => void
  // 대화 목록에 보일 대화의 제목과 마지막 메시지 시각
  chatTitle: string
  lastMessageAt: string | undefined
  onOpenConversation: () => void
  isSignedIn: boolean
  onSignIn: () => void
  onSignOut: () => void
  onOpenSettings: () => void
  onOpenShortcuts: () => void
}

// Codex 탭의 제목 줄 (#296). 왼쪽에 대화 제목이, 오른쪽에 메뉴를 여는 아이콘이 있다
export function CodexChatHeader({
  title,
  isHome,
  onOpenHome,
  chatTitle,
  lastMessageAt,
  onOpenConversation,
  isSignedIn,
  onSignIn,
  onSignOut,
  onOpenSettings,
  onOpenShortcuts,
}: CodexChatHeaderProps) {
  // [React] useState: 열린 메뉴. 바뀌면 화면이 다시 그려진다. 닫혀 있으면 undefined
  const [openMenu, setOpenMenu] = useState<OpenMenu>()

  // 시계 아이콘의 대화 목록이 열렸으면 true
  const [isHistoryOpen, setIsHistoryOpen] = useState(false)

  // 같은 아이콘을 다시 누르면 닫고, 아니면 그 아이콘 아래에 메뉴를 연다
  const toggleMenu = (
    name: OpenMenu['name'],
    event: MouseEvent<HTMLButtonElement>,
  ) => {
    // 이 클릭이 메뉴의 '밖을 누르면 닫기'로 이어지지 않게 막는다
    event.stopPropagation()
    setIsHistoryOpen(false)
    if (openMenu?.name === name) {
      setOpenMenu(undefined)
      return
    }
    const buttonRect = event.currentTarget.getBoundingClientRect()
    setOpenMenu({ name, x: buttonRect.right, y: buttonRect.bottom + MENU_GAP })
  }

  const toggleHistory = (event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation()
    setOpenMenu(undefined)
    setIsHistoryOpen(!isHistoryOpen)
  }

  return (
    <div className={styles.header}>
      {!isHome && (
        <IconButton icon="arrow-left" label="Back" onClick={onOpenHome} />
      )}
      <span className={styles.title}>{title}</span>
      {!isHome && (
        <IconButton
          icon="ellipsis"
          label="Chat actions"
          onClick={(event) => toggleMenu('more', event)}
        />
      )}
      <IconButton icon="history" label="Recent chats" onClick={toggleHistory} />
      <IconButton
        icon="settings-gear"
        label="Codex settings"
        onClick={(event) => toggleMenu('settings', event)}
      />
      <IconButton icon="edit" label="New chat" onClick={onOpenHome} />
      {/* [React] 조건 && <태그>: 열린 메뉴가 있을 때만 그린다 */}
      {openMenu && (
        <ContextMenu
          x={openMenu.x}
          y={openMenu.y}
          isCodexMenu
          items={
            openMenu.name === 'more'
              ? MORE_MENU_ITEMS
              : getSettingsMenuItems({
                  isSignedIn,
                  onSignIn,
                  onSignOut,
                  onOpenSettings,
                  onOpenShortcuts,
                })
          }
          onClose={() => setOpenMenu(undefined)}
        />
      )}
      {isHistoryOpen && (
        <CodexChatHistory
          title={chatTitle}
          lastMessageAt={lastMessageAt}
          onOpenConversation={onOpenConversation}
          onClose={() => setIsHistoryOpen(false)}
        />
      )}
    </div>
  )
}

// 톱니바퀴 메뉴. 실제 Codex 창에는 맨 위에 이메일이 있지만 옆 사람이 볼 수 있어서 넣지 않는다.
// 로그인하지 않았으면 계정 줄을 빼고 Log out 대신 Log in을 보여 준다
function getSettingsMenuItems({
  isSignedIn,
  onSignIn,
  onSignOut,
  onOpenSettings,
  onOpenShortcuts,
}: Pick<
  CodexChatHeaderProps,
  'isSignedIn' | 'onSignIn' | 'onSignOut' | 'onOpenSettings' | 'onOpenShortcuts'
>): ContextMenuItem[] {
  const settingsItems: ContextMenuItem[] = [
    { label: 'Codex settings', onSelect: onOpenSettings },
    { label: 'Keyboard shortcuts', onSelect: onOpenShortcuts },
  ]
  if (!isSignedIn) {
    return [...settingsItems, { label: 'Log in', onSelect: onSignIn }]
  }
  return [
    { label: 'Personal account', isDisabled: true },
    'separator',
    ...settingsItems,
    { label: 'Log out', onSelect: onSignOut },
  ]
}
