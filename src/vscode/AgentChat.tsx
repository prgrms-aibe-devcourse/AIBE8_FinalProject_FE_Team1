import type { ChatRooms } from '../domains/chat/useChatRooms'
import { ClaudeCodeChat } from './ClaudeCodeChat'
import { CodexChat } from './CodexChat'
import type { WorkbenchState } from './useWorkbench'

type AgentChatProps = {
  // App이 useWorkbench()로 만든 상태와 동작. 보고 있는 탭과 로그인 정보를 여기서 꺼낸다
  workbench: WorkbenchState
  // 내 1:1 대화방 목록. 탭 옆 배지도 같은 목록을 쓰므로, 탭을 그리는 창이 한 번 받아 넘긴다
  chatRooms: ChatRooms
}

// AI agent 창의 대화 내용과 입력칸. Codex 탭은 CodexChat이, Claude Code 탭은 ClaudeCodeChat이 그린다.
// VSCode 화면의 보조 사이드바와 IntelliJ 화면의 AI Chat 창이 같이 쓴다
export function AgentChat({ workbench, chatRooms }: AgentChatProps) {
  const { agentTab, member, signInFlow, auth } = workbench
  // [React] 조건 ? A : B: Codex 탭이면 CodexChat을, 아니면 ClaudeCodeChat을 그린다.
  // 탭을 바꾸면 보던 쪽이 화면에서 사라지고, 돌아오면 처음부터 다시 그려진다
  return agentTab === 'codex' ? (
    <CodexChat
      isSignedIn={member !== undefined}
      onSignIn={() => signInFlow.open()}
      onSignOut={() => void auth.signOut()}
      onOpenSettings={() => workbench.openSettings()}
      onOpenShortcuts={workbench.menuActions.onOpenShortcuts}
    />
  ) : (
    <ClaudeCodeChat
      memberId={member?.id}
      chatRooms={chatRooms}
      onSignIn={() => signInFlow.open()}
    />
  )
}
