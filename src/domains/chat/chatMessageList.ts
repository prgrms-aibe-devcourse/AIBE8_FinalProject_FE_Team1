import type { ChatMessage } from '../../api/chat'

// 메시지 하나를 목록에 넣는다. messages는 오래된 순서다.
// 내가 보낸 메시지는 보내기 응답과 실시간 받기로 두 번 오므로 id가 같으면 넣지 않는다.
// 거의 동시에 보낸 메시지는 뒤바뀌어 도착할 수 있어서 id 순서로 맞춘다
export function addChatMessage(
  messages: ChatMessage[],
  added: ChatMessage,
): ChatMessage[] {
  if (messages.some((message) => message.id === added.id)) {
    return messages
  }
  return [...messages, added].sort((a, b) => a.id - b.id)
}
