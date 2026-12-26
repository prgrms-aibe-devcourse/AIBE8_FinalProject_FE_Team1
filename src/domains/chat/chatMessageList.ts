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

// 조회 API로 받은 최신 메시지(latest)를 목록에 반영한다. 둘 다 오래된 순서다.
// 조회를 기다리는 동안 실시간으로 받은 메시지는 남긴다.
// latest의 첫 메시지보다 오래된 메시지는 버린다. 끊긴 동안 50개 넘게 쌓였으면 그 사이가 비기 때문이다
export function applyLatestMessages(
  messages: ChatMessage[],
  latest: ChatMessage[],
): ChatMessage[] {
  if (latest.length === 0) {
    return messages
  }
  const kept = messages.filter((message) => message.id >= latest[0].id)
  return latest.reduce(addChatMessage, kept)
}
