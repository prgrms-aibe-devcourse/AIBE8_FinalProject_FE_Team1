import type { ChatRoom, FriendChatMessage } from '../../api/chat'
import type { Friend } from '../../api/friend'

// 1:1 대화 목록의 한 줄 (#318). 친구이거나, 친구를 끊었지만 나눈 대화가 남은 회원이다
export type ChatPartner = {
  // 아직 대화하지 않은 친구면 undefined
  roomId: number | undefined
  memberId: number
  nickname: string
  unreadCount: number
  // 지금 메시지를 보낼 수 있으면 true. false면 지난 대화만 볼 수 있다 (#332)
  active: boolean
  // 아직 대화하지 않은 친구면 undefined (#375)
  lastMessage: FriendChatMessage | undefined
}

// 모든 대화방의 안 읽은 메시지 수를 더한다 (#328). 아직 받지 못했으면 0
export function countUnreadMessages(rooms: ChatRoom[] | undefined): number {
  return rooms?.reduce((sum, room) => sum + room.unreadCount, 0) ?? 0
}

// 대화방 목록과 친구 목록을 하나로 합친다.
// 대화방은 서버가 준 순서(최근에 대화한 순서)대로 위에, 아직 대화하지 않은 친구는 그 아래에 놓는다.
// 다시 친구가 된 상대는 옛 대화방만 있으면 새로 대화할 줄도 나온다 (#332)
export function toChatPartners(
  friends: Friend[],
  rooms: ChatRoom[],
): ChatPartner[] {
  const activeMemberIds = new Set(
    rooms.filter((room) => room.active).map((room) => room.memberId),
  )
  return [
    ...rooms.map((room) => ({
      ...room,
      nickname: room.nickname ?? '탈퇴한 사용자',
    })),
    ...friends
      .filter((friend) => !activeMemberIds.has(friend.memberId))
      .map((friend) => ({
        ...friend,
        roomId: undefined,
        unreadCount: 0,
        active: true,
        lastMessage: undefined,
      })),
  ]
}

// 다시 받은 목록에서 고른 줄을 찾는다 (#332).
// 고를 때 대화방이 없었으면 그 뒤에 생긴 대화방을 찾는다. 옛 대화방에는 새 메시지가 오지 않으므로 보낼 수 있는 방이다
export function findChatPartner(
  partners: ChatPartner[],
  { memberId, roomId }: Pick<ChatPartner, 'memberId' | 'roomId'>,
): ChatPartner | undefined {
  return partners.find((partner) =>
    roomId === undefined
      ? partner.memberId === memberId && partner.active
      : partner.roomId === roomId,
  )
}
