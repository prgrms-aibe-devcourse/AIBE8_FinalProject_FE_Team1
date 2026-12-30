import type { ChatRoom } from '../../api/chat'
import type { Friend } from '../../api/friend'

// 1:1 대화 목록의 한 줄 (#318). 친구이거나, 친구를 끊었지만 나눈 대화가 남은 회원이다
export type ChatPartner = {
  memberId: number
  nickname: string
  unreadCount: number
  // 나눈 대화가 있으면 true. 나갈 채팅방이 있는지 안다 (#319)
  hasRoom: boolean
}

// 모든 대화방의 안 읽은 메시지 수를 더한다 (#328). 아직 받지 못했으면 0
export function countUnreadMessages(rooms: ChatRoom[] | undefined): number {
  return rooms?.reduce((sum, room) => sum + room.unreadCount, 0) ?? 0
}

// 대화방 목록과 친구 목록을 하나로 합친다.
// 대화방은 서버가 준 순서(최근에 대화한 순서)대로 위에, 아직 대화하지 않은 친구는 그 아래에 놓는다
export function toChatPartners(
  friends: Friend[],
  rooms: ChatRoom[],
): ChatPartner[] {
  const roomIds = new Set(rooms.map((room) => room.memberId))
  return [
    ...rooms.map((room) => ({
      ...room,
      nickname: room.nickname ?? '탈퇴한 사용자',
      hasRoom: true,
    })),
    ...friends
      .filter((friend) => !roomIds.has(friend.memberId))
      .map((friend) => ({ ...friend, unreadCount: 0, hasRoom: false })),
  ]
}
