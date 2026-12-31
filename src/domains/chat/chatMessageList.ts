import type { ChatMessage, FriendChatMessage } from '../../api/chat'
import type { CursorResponse } from '../../api/cursorResponse'

// 지금까지 받은 메시지와 그보다 이전 메시지를 이어 받을 위치.
// T는 메시지의 타입이다. 익명 전체 채팅은 ChatMessage, 1:1 채팅은 FriendChatMessage다
export type ChatHistory<T> = {
  // 오래된 순서. 중간에 빠진 메시지가 없어야 한다
  messages: T[]
  // 이전 메시지를 받을 때 보낼 cursor. 더 받을 이전 메시지가 없으면 undefined
  olderCursor: string | undefined
}

// 메시지 하나를 목록에 넣는다. messages는 오래된 순서다.
// 내가 보낸 메시지는 보내기 응답과 실시간 받기로 두 번 오고, 가려진 메시지는 같은 id로 또 온다 (#335).
// 그래서 id가 같으면 나중에 받은 것으로 바꾼다.
// 거의 동시에 보낸 메시지는 뒤바뀌어 도착할 수 있어서 id 순서로 맞춘다.
// 실시간으로 받은 메시지는 mine이 항상 false라서 이미 내 메시지로 받았으면 그대로 둔다 (#344).
// T는 넘겨준 메시지의 타입이다. 익명 전체 채팅과 1:1 채팅의 메시지는 모양이 달라서 id만 있으면 받는다
export function addChatMessage<T extends { id: number; mine?: boolean }>(
  messages: T[],
  added: T,
): T[] {
  if (messages.some((message) => message.id === added.id)) {
    return messages.map((message) => {
      if (message.id !== added.id) {
        return message
      }
      return message.mine ? { ...added, mine: true } : added
    })
  }
  return [...messages, added].sort((a, b) => a.id - b.id)
}

// 익명 전체 채팅에서 내가 쓴 메시지인지 (#344). nickname은 내 오늘 익명 이름이다.
// 다른 창에서 보낸 내 메시지는 실시간으로 와서 mine이 false이므로 이름도 비교한다
export function isMyMessage(
  message: ChatMessage,
  nickname: string | undefined,
): boolean {
  return message.mine || message.nickname === nickname
}

// 실시간으로 받은 메시지를 목록에 넣는다 (#335).
// 아직 불러오지 않은 이전 메시지가 가려져서 온 것이면 버린다. 넣으면 그 사이의 메시지가 빠져 보인다
export function addReceivedMessage<T extends { id: number; mine?: boolean }>(
  history: ChatHistory<T>,
  received: T,
): ChatHistory<T> {
  const firstId = history.messages[0]?.id
  if (history.olderCursor !== undefined && received.id < firstId) {
    return history
  }
  return { ...history, messages: addChatMessage(history.messages, received) }
}

// 실시간으로 받은 메시지가 지금 보고 있는 대화의 것인지 (#332).
// 대화방이 아직 없으면 그 친구와 주고받은 메시지가 새 대화방의 첫 메시지다. 옛 대화방에는 새 메시지가 오지 않는다
export function isInOpenChat(
  message: Pick<FriendChatMessage, 'roomId' | 'senderId' | 'receiverId'>,
  open: { friendId?: number; roomId?: number },
): boolean {
  if (open.friendId === undefined) {
    return false
  }
  return open.roomId === undefined
    ? message.senderId === open.friendId || message.receiverId === open.friendId
    : message.roomId === open.roomId
}

// 조회 API로 받은 최신 메시지(latest)를 목록에 넣는다. 조회를 기다리는 동안 실시간으로 받은 메시지는 남긴다.
// latest의 첫 메시지가 목록에 있으면 서로 이어지므로 그보다 오래된 메시지도 남긴다.
// 없으면 끊긴 동안 50개 넘게 쌓여 그 사이가 비었을 수 있으므로 latest보다 오래된 메시지를 버린다
export function mergeLatestMessages<T extends { id: number; mine?: boolean }>(
  messages: T[],
  latest: T[],
): T[] {
  if (latest.length === 0) {
    return messages
  }
  const firstId = latest[0].id
  const kept = messages.some((message) => message.id === firstId)
    ? messages
    : messages.filter((message) => message.id >= firstId)
  return latest.reduce(addChatMessage, kept)
}

// 조회 API로 받은 최신 메시지(latest)를 목록에 반영한다.
// 불러온 이전 메시지(#264)를 남겼으면 cursor도 그대로 두고, 버렸으면 latest의 cursor로 바꾼다
export function applyLatestMessages<T extends { id: number; mine?: boolean }>(
  history: ChatHistory<T>,
  latest: CursorResponse<T>,
): ChatHistory<T> {
  if (latest.items.length === 0) {
    return history
  }
  const firstId = latest.items[0].id
  const isContinued = history.messages.some((message) => message.id === firstId)
  return {
    messages: mergeLatestMessages(history.messages, latest.items),
    olderCursor: isContinued ? history.olderCursor : toOlderCursor(latest),
  }
}

// cursor로 받은 이전 메시지(older)를 목록 앞에 붙인다 (#264).
// 기다리는 동안 목록이 최신 메시지로 바뀌었으면 cursor도 바뀌어 있다. 그때 붙이면 사이가 비므로 버린다
export function addOlderMessages<T>(
  history: ChatHistory<T>,
  cursor: string,
  older: CursorResponse<T>,
): ChatHistory<T> {
  if (history.olderCursor !== cursor) {
    return history
  }
  return {
    messages: [...older.items, ...history.messages],
    olderCursor: toOlderCursor(older),
  }
}

// Codex 탭을 보고 있지 않을 때 온 메시지 (#266)
export type UnreadMessages = {
  // 이 id까지는 본 것으로 여긴다
  seenId: number
  messages: ChatMessage[]
}

// 받은 메시지 가운데 아직 보지 않은 것만 넣는다.
// 다시 연결될 때마다 최신 50개를 또 받으므로 본 메시지와 이미 넣은 메시지는 세지 않는다
export function addUnreadMessages(
  unread: UnreadMessages,
  received: ChatMessage[],
): UnreadMessages {
  return {
    ...unread,
    messages: received
      .filter((message) => message.id > unread.seenId)
      .reduce(addChatMessage, unread.messages),
  }
}

function toOlderCursor<T>(page: CursorResponse<T>): string | undefined {
  return page.hasNext ? (page.nextCursor ?? undefined) : undefined
}
