import type { ReactElement } from 'react'
import { ClaudeCodeIcon } from './icons/ClaudeCodeIcon'
import { CodexIcon } from './icons/CodexIcon'

export type AgentTab = 'codex' | 'claude-code'

// 노션 요구사항: Codex 탭은 익명 전체 채팅, Claude Code 탭은 친구와 1:1 채팅
export const AGENT_TABS: {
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
