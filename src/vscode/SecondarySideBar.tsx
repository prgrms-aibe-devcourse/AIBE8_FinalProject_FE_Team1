import { countUnreadMessages } from '../domains/chat/chatPartners'
import { useChatRooms } from '../domains/chat/useChatRooms'
import { AgentChat } from './AgentChat'
import { AGENT_TABS } from './agentTabs'
import { CountBadge } from './CountBadge'
import { IconButton } from './IconButton'
import { useShortcutFormatter } from './usePlatform'
import type { WorkbenchState } from './useWorkbench'
import styles from './SecondarySideBar.module.css'

type SecondarySideBarProps = {
  // App이 useWorkbench()로 만든 상태와 동작. 창 너비, 보고 있는 탭, 안 읽은 메시지 개수를 여기서 꺼낸다
  workbench: WorkbenchState
}

// 오른쪽 AI agent 창 모양의 채팅. 여기서는 탭과 버튼만 그리고, 대화는 AgentChat이 맡는다
export function SecondarySideBar({ workbench }: SecondarySideBarProps) {
  // 단축키를 지금 OS 모양(⌥⌘B / Ctrl+Alt+B)으로 바꿔 주는 함수
  const shortcut = useShortcutFormatter()
  // 1:1 대화방 목록. 어느 탭을 보고 있어도 배지를 그려야 해서 여기서 받아 AgentChat에 넘긴다 (#328)
  const chatRooms = useChatRooms(
    workbench.member?.id,
    workbench.agentTab === 'claude-code',
  )

  return (
    <aside
      className={styles.secondarySideBar}
      style={{ width: workbench.secondarySideBarWidth.size }}
    >
      <div className={styles.header}>
        <div className={styles.tabs}>
          {AGENT_TABS.map((agentTab) => (
            <button
              key={agentTab.tab}
              type="button"
              className={
                agentTab.tab === workbench.agentTab
                  ? styles.activeTab
                  : styles.tab
              }
              onClick={() => workbench.setAgentTab(agentTab.tab)}
            >
              {agentTab.icon}
              {agentTab.label}
              {/* 0이면 CountBadge가 아무것도 그리지 않는다 */}
              <CountBadge
                count={
                  agentTab.tab === 'codex'
                    ? workbench.unreadChatCount
                    : countUnreadMessages(chatRooms.rooms)
                }
              />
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
          onClick={workbench.layout.toggleSecondarySideBar}
        />
      </div>

      <AgentChat workbench={workbench} chatRooms={chatRooms} />
    </aside>
  )
}
