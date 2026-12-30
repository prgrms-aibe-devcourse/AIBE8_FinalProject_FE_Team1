import type { FriendChatMessage } from '../../api/chat'

// 상대에게 받은 마지막 메시지의 id (#347). 없으면 undefined
// untilId: 이 메시지까지만 찾는다. 위로 올려 둔 동안 와서 아직 보지 않은 메시지를 뺄 때 넘긴다
export function findLastReceivedId(
  messages: Pick<FriendChatMessage, 'id' | 'senderId'>[],
  friendId: number,
  untilId = Infinity,
): number | undefined {
  return messages.findLast(
    ({ id, senderId }) => senderId === friendId && id <= untilId,
  )?.id
}
