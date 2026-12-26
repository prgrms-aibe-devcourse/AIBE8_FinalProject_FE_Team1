import { useState, type FormEvent, type ReactElement } from 'react'
import { ClaudeCodeIcon } from './icons/ClaudeCodeIcon'
import { CodexIcon } from './icons/CodexIcon'
import { CodexChat } from './CodexChat'
import { CountBadge } from './CountBadge'
import { IconButton } from './IconButton'
import { useShortcutFormatter } from './usePlatform'
import styles from './SecondarySideBar.module.css'

export type AgentTab = 'codex' | 'claude-code'

// 노션 요구사항: Codex 탭은 익명 전체 채팅, Claude Code 탭은 친구와 1:1 채팅
const AGENT_TABS: {
  tab: AgentTab
  label: string
  icon: ReactElement
}[] = [
  {
    tab: 'codex',
    label: 'Codex',
    icon: <CodexIcon />,
  },
  {
    tab: 'claude-code',
    label: 'Claude Code',
    icon: <ClaudeCodeIcon />,
  },
]

type SecondarySideBarProps = {
  // AI agent 창 너비(px). Workbench가 경계선을 끈 만큼 바꿔서 넘겨준다
  width: number
  activeTab: AgentTab
  onSelectTab: (tab: AgentTab) => void
  onClose: () => void
  // 로그인했는지. 로그인해야 Codex 탭에서 메시지를 보낼 수 있다
  isSignedIn: boolean
  // 로그인 선택창을 연다. 로그인하지 않고 Codex 탭의 입력창을 누르면 부른다
  onSignIn: () => void
  // Codex 탭을 보고 있지 않을 때 온 메시지 개수. 보고 있으면 0이다
  unreadChatCount: number
}

// AI agent 창 모양의 채팅. Codex 탭은 CodexChat이 그린다.
// Claude Code 탭은 아직 서버에 연결하지 않아서 입력한 메시지를 화면에만 쌓는다
export function SecondarySideBar({
  width,
  activeTab,
  onSelectTab,
  onClose,
  isSignedIn,
  onSignIn,
  unreadChatCount,
}: SecondarySideBarProps) {
  const [messages, setMessages] = useState<string[]>([])
  const [draft, setDraft] = useState('')
  // 단축키를 지금 OS 모양(⌥⌘B / Ctrl+Alt+B)으로 바꿔 주는 함수
  const shortcut = useShortcutFormatter()

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    const message = draft.trim()
    if (message === '') {
      return
    }
    setMessages([...messages, message])
    setDraft('')
  }

  return (
    <aside className={styles.secondarySideBar} style={{ width }}>
      <div className={styles.header}>
        <div className={styles.tabs}>
          {AGENT_TABS.map((agentTab) => (
            <button
              key={agentTab.tab}
              type="button"
              className={
                agentTab.tab === activeTab ? styles.activeTab : styles.tab
              }
              onClick={() => onSelectTab(agentTab.tab)}
            >
              {agentTab.icon}
              {agentTab.label}
              {/* 0이면 CountBadge가 아무것도 그리지 않는다 */}
              {agentTab.tab === 'codex' && (
                <CountBadge count={unreadChatCount} />
              )}
            </button>
          ))}
        </div>
        {/* 창이 좁아지면 이 버튼들이 뒤에서부터 다음 줄로 밀려나 가려진다 (탭과 닫기 버튼은 늘 보인다) */}
        <div className={styles.actions}>
          <IconButton icon="add" label="New Chat" />
          <IconButton icon="history" label="Show Chats..." />
          <IconButton icon="ellipsis" label="More Actions..." />
        </div>
        <IconButton
          icon="close"
          label={`Hide Secondary Side Bar (${shortcut('Cmd+Alt+B')})`}
          onClick={onClose}
        />
      </div>

      {/* [React] 조건 ? A : B — Codex 탭이면 CodexChat을, 아니면 Claude Code 탭 내용을 그린다.
          탭을 바꾸면 CodexChat이 화면에서 사라지고, 돌아오면 처음부터 다시 그려진다 */}
      {activeTab === 'codex' ? (
        <CodexChat isSignedIn={isSignedIn} onSignIn={onSignIn} />
      ) : (
        <>
          <div className={styles.messages}>
            {messages.length === 0 ? (
              <p className={styles.emptyMessage}>
                Pick a friend to start a private chat.
              </p>
            ) : (
              messages.map((message, index) => (
                <p key={index} className={styles.message}>
                  {message}
                </p>
              ))
            )}
          </div>

          <form className={styles.inputBox} onSubmit={handleSubmit}>
            <input
              className={styles.input}
              value={draft}
              placeholder="Ask a question or type / for commands"
              onChange={(event) => setDraft(event.target.value)}
            />
            <button
              type="submit"
              className={styles.sendButton}
              aria-label="Send"
            >
              <i className="codicon codicon-send" />
            </button>
          </form>
        </>
      )}
    </aside>
  )
}
