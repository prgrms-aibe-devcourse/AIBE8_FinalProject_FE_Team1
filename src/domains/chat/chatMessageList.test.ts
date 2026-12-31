import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { ChatMessage, FriendChatMessage } from '../../api/chat'
import type { CursorResponse } from '../../api/cursorResponse'
import {
  addChatMessage,
  addOlderMessages,
  addReceivedMessage,
  addUnreadMessages,
  applyLatestMessages,
  isInOpenChat,
  isMyMessage,
  mergeLatestMessages,
} from './chatMessageList.ts'

function messagesOf(...ids: number[]): ChatMessage[] {
  return ids.map((id) => ({
    id,
    nickname: '졸린 자바',
    content: '안녕하세요',
    hidden: false,
    mine: false,
    createdAt: '2026-12-26T09:00:00',
  }))
}

// 백엔드처럼 첫 메시지의 id를 nextCursor로 준다
function pageOf(ids: number[], hasNext: boolean): CursorResponse<ChatMessage> {
  return { items: messagesOf(...ids), nextCursor: String(ids[0]), hasNext }
}

function idsOf(messages: ChatMessage[]): number[] {
  return messages.map((message) => message.id)
}

test('같은 메시지가 두 번 와도 한 번만 넣는다', () => {
  // given
  const current = messagesOf(1, 2)
  // when
  const result = addChatMessage(current, messagesOf(2)[0])
  // then
  assert.deepEqual(idsOf(result), [1, 2])
})

test('보고 있던 메시지가 가려지면 그 자리에서 바뀐다', () => {
  // given
  const history = { messages: messagesOf(1, 2, 3), olderCursor: undefined }
  const hidden = { ...messagesOf(2)[0], content: '가려짐', hidden: true }
  // when
  const result = addReceivedMessage(history, hidden)
  // then
  assert.deepEqual(result.messages, [
    history.messages[0],
    hidden,
    history.messages[2],
  ])
})

test('내 메시지가 가려졌다가 돌아와도 내 메시지로 남는다', () => {
  // given
  const current = [{ ...messagesOf(1)[0], mine: true }]
  // when: 실시간으로 받은 메시지는 mine이 항상 false다
  const hidden = addChatMessage(current, {
    ...messagesOf(1)[0],
    hidden: true,
  })
  const result = addChatMessage(hidden, messagesOf(1)[0])
  // then
  assert.deepEqual(result, current)
})

test('어제의 익명 이름으로 쓴 메시지도 내 메시지로 본다', () => {
  // given
  const [message] = messagesOf(1)
  // when, then
  assert.equal(isMyMessage({ ...message, mine: true }, '배고픈 자바'), true)
  assert.equal(isMyMessage(message, '졸린 자바'), true)
  assert.equal(isMyMessage(message, '배고픈 자바'), false)
})

test('불러오지 않은 이전 메시지가 가려져서 오면 넣지 않는다', () => {
  // given: 이전 메시지가 더 있고 5번부터 보고 있다
  const history = { messages: messagesOf(5, 6), olderCursor: '5' }
  // when
  const result = addReceivedMessage(history, messagesOf(2)[0])
  // then
  assert.deepEqual(idsOf(result.messages), [5, 6])
})

test('끊긴 동안 가려진 메시지는 다시 받은 최신 메시지로 바뀐다', () => {
  // given
  const history = { messages: messagesOf(1, 2), olderCursor: undefined }
  const latest = pageOf([1, 2], false)
  latest.items[0].hidden = true
  // when
  const result = applyLatestMessages(history, latest)
  // then
  assert.equal(result.messages[0].hidden, true)
})

test('본 메시지가 가려져서 또 와도 안 읽은 메시지로 세지 않는다', () => {
  // given
  const unread = { seenId: 3, messages: messagesOf(4) }
  // when
  const result = addUnreadMessages(unread, messagesOf(2, 4))
  // then
  assert.deepEqual(idsOf(result.messages), [4])
})

test('늦게 도착한 앞 메시지는 제자리에 넣는다', () => {
  // given
  const current = messagesOf(1, 3)
  // when
  const result = addChatMessage(current, messagesOf(2)[0])
  // then
  assert.deepEqual(idsOf(result), [1, 2, 3])
})

test('다시 받은 최신 메시지로 끊긴 동안의 빈 곳을 채운다', () => {
  // given: 2번까지 보다가 끊겼고, 다시 연결되자마자 5번이 먼저 왔다
  const history = { messages: messagesOf(1, 2, 5), olderCursor: undefined }
  // when
  const result = applyLatestMessages(history, pageOf([1, 2, 3, 4], false))
  // then
  assert.deepEqual(idsOf(result.messages), [1, 2, 3, 4, 5])
})

test('다시 연결되어도 최신 메시지와 이어지면 불러온 이전 메시지를 남긴다', () => {
  // given: 이전 메시지까지 불러와 3번부터 보고 있다
  const history = { messages: messagesOf(3, 4, 5, 6), olderCursor: '3' }
  // when
  const result = applyLatestMessages(history, pageOf([5, 6, 7], true))
  // then: 이전 메시지는 5번이 아니라 3번 앞부터 이어 받는다
  assert.deepEqual(idsOf(result.messages), [3, 4, 5, 6, 7])
  assert.equal(result.olderCursor, '3')
})

test('최신 메시지와 이어지지 않는 옛 메시지는 버린다', () => {
  // given: 끊긴 동안 많이 쌓여서 3~9번은 받을 수 없다
  const history = { messages: messagesOf(1, 2), olderCursor: undefined }
  // when
  const result = applyLatestMessages(history, pageOf([10, 11], true))
  // then: 버린 메시지는 10번 앞부터 다시 받을 수 있다
  assert.deepEqual(idsOf(result.messages), [10, 11])
  assert.equal(result.olderCursor, '10')
})

test('이전 메시지를 앞에 붙이고 더 없으면 그만 받는다', () => {
  // given
  const history = { messages: messagesOf(3, 4), olderCursor: '3' }
  // when
  const result = addOlderMessages(history, '3', pageOf([1, 2], false))
  // then
  assert.deepEqual(idsOf(result.messages), [1, 2, 3, 4])
  assert.equal(result.olderCursor, undefined)
})

test('기다리는 동안 목록이 바뀌었으면 늦게 온 이전 메시지를 붙이지 않는다', () => {
  // given: 3번 앞을 요청한 뒤 다시 연결되어 목록이 10번부터로 바뀌었다
  const history = { messages: messagesOf(10, 11), olderCursor: '10' }
  // when
  const result = addOlderMessages(history, '3', pageOf([1, 2], false))
  // then
  assert.deepEqual(result, history)
})

test('1:1 대화에도 이전 메시지를 앞에 붙이고 이어 받을 위치를 바꾼다', () => {
  // given
  const toFriendMessage = (id: number): FriendChatMessage => ({
    ...messagesOf(id)[0],
    roomId: 1,
    senderId: 1,
    receiverId: 2,
  })
  const opened = applyLatestMessages(
    { messages: [], olderCursor: undefined },
    { items: [5, 6].map(toFriendMessage), nextCursor: '5', hasNext: true },
  )

  // when
  const result = addOlderMessages(opened, '5', {
    items: [3, 4].map(toFriendMessage),
    nextCursor: '3',
    hasNext: true,
  })

  // then
  assert.deepEqual(
    result.messages.map((message) => message.id),
    [3, 4, 5, 6],
  )
  assert.equal(result.olderCursor, '3')
})

test('다시 연결하면서 또 받은 메시지는 읽지 않은 메시지로 한 번만 센다', () => {
  // given: 5번까지 봤고 실시간으로 6번이 왔다
  const unread = addUnreadMessages({ seenId: 5, messages: [] }, messagesOf(6))
  // when: 다시 연결되어 이미 본 4~5번과 6번과 놓친 7번을 함께 받았다
  const result = addUnreadMessages(unread, messagesOf(4, 5, 6, 7))
  // then
  assert.deepEqual(idsOf(result.messages), [6, 7])
})

test('다시 연결하면 끊긴 동안 온 메시지를 이어 붙인다', () => {
  // given
  const shown = messagesOf(1, 2, 3)

  // when
  const merged = mergeLatestMessages(shown, messagesOf(2, 3, 4, 5))

  // then
  assert.deepEqual(idsOf(merged), [1, 2, 3, 4, 5])
})

test('끊긴 동안 너무 많이 쌓여 사이가 비면 앞의 메시지를 버린다', () => {
  // given
  const shown = messagesOf(1, 2)

  // when
  const merged = mergeLatestMessages(shown, messagesOf(8, 9))

  // then
  assert.deepEqual(idsOf(merged), [8, 9])
})

test('보고 있는 대화방의 메시지만 그 대화의 것으로 본다', () => {
  // given: 같은 친구와 옛 대화방 20번과 새 대화방 21번이 있다
  const friendId = 2
  const message = { roomId: 21, senderId: friendId, receiverId: 1 }

  // when & then
  assert.equal(isInOpenChat(message, { friendId, roomId: 21 }), true)
  assert.equal(isInOpenChat(message, { friendId, roomId: 20 }), false)
  assert.equal(isInOpenChat(message, {}), false)
})

test('아직 대화방이 없으면 그 친구와 주고받은 메시지를 그 대화의 것으로 본다', () => {
  // given
  const received = { roomId: 21, senderId: 2, receiverId: 1 }
  const sent = { roomId: 21, senderId: 1, receiverId: 2 }

  // when & then
  assert.equal(isInOpenChat(received, { friendId: 2 }), true)
  assert.equal(isInOpenChat(sent, { friendId: 2 }), true)
  assert.equal(isInOpenChat(received, { friendId: 3 }), false)
})
