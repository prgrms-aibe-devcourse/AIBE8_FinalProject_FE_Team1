import { countUnreadMessages } from '../domains/chat/chatPartners'
import { useChatRooms } from '../domains/chat/useChatRooms'
import { AgentChat } from '../vscode/AgentChat'
import { AGENT_TABS } from '../vscode/agentTabs'
import { CountBadge } from '../vscode/CountBadge'
import type { WorkbenchState } from '../vscode/useWorkbench'
import { ToolWindowAction } from './ToolWindowAction'
import toolWindowStyles from './ToolWindow.module.css'
import styles from './AiChatToolWindow.module.css'

type AiChatToolWindowProps = {
  workbench: WorkbenchState
}

// 오른쪽 AI Chat 창. 탭과 대화는 VSCode 화면의 AI agent 창과 같고 틀만 IntelliJ 모양이다
export function AiChatToolWindow({ workbench }: AiChatToolWindowProps) {
  const { agentTab, setAgentTab, layout, secondarySideBarWidth } = workbench
  // 1:1 대화방 목록. 어느 탭을 보고 있어도 배지를 그려야 해서 여기서 받아 AgentChat에 넘긴다 (#328)
  const chatRooms = useChatRooms(
    workbench.member?.id,
    agentTab === 'claude-code',
  )
  return (
    <section
      className={toolWindowStyles.toolWindow}
      style={{ width: secondarySideBarWidth.size }}
      aria-label="AI Chat"
    >
      <div className={toolWindowStyles.header}>
        <span className={toolWindowStyles.title}>AI Chat</span>
        {/* [React] 배열.map: 탭마다 <button>을 하나씩 만든다. 누르면 agentTab이 바뀌어 그 탭의 대화가 보인다 */}
        {AGENT_TABS.map(({ tab, label }) => (
          <button
            key={tab}
            type="button"
            className={tab === agentTab ? styles.activeTab : styles.tab}
            aria-pressed={tab === agentTab}
            onClick={() => setAgentTab(tab)}
          >
            {label}
            {/* 안 읽은 메시지 개수. 0이면 CountBadge가 아무것도 그리지 않는다 */}
            <CountBadge
              count={
                tab === 'codex'
                  ? workbench.unreadChatCount
                  : countUnreadMessages(chatRooms.rooms)
              }
            />
          </button>
        ))}
        <div className={toolWindowStyles.spacer} />
        <ToolWindowAction icon="add" label="New Chat" />
        <ToolWindowAction icon="moreVertical" label="Options" />
        <ToolWindowAction
          icon="hide"
          label="Hide"
          onClick={layout.toggleSecondarySideBar}
        />
      </div>
      <AgentChat workbench={workbench} chatRooms={chatRooms} />
    </section>
  )
}
