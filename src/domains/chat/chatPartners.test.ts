import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  countUnreadMessages,
  findChatPartner,
  toChatPartners,
} from './chatPartners.ts'

const lastMessage = {
  id: 7,
  roomId: 20,
  senderId: 2,
  receiverId: 9,
  nickname: '친구',
  content: '마지막 메시지',
  hidden: false,
  createdAt: '2026-12-31T09:00:00',
}

test('대화방을 먼저 놓고 아직 대화하지 않은 친구를 그 아래에 놓는다', () => {
  // given: 3번과는 친구를 끊었고 1번과는 아직 대화하지 않았다
  const friends = [
    { memberId: 1, nickname: '새친구' },
    { memberId: 2, nickname: '친구' },
  ]
  const rooms = [
    {
      roomId: 30,
      memberId: 3,
      nickname: '끊은친구',
      unreadCount: 0,
      active: false,
      lastMessage,
    },
    {
      roomId: 20,
      memberId: 2,
      nickname: '친구',
      unreadCount: 5,
      active: true,
      lastMessage,
    },
  ]

  // when
  const partners = toChatPartners(friends, rooms)

  // then
  assert.deepEqual(partners, [
    ...rooms,
    {
      roomId: undefined,
      memberId: 1,
      nickname: '새친구',
      unreadCount: 0,
      active: true,
      lastMessage: undefined,
    },
  ])
})

test('다시 친구가 된 상대는 옛 대화방이 있어도 새로 대화할 줄이 따로 나온다', () => {
  // given
  const friends = [{ memberId: 2, nickname: '친구' }]
  const oldRoom = {
    roomId: 20,
    memberId: 2,
    nickname: '친구',
    unreadCount: 1,
    active: false,
    lastMessage,
  }

  // when
  const partners = toChatPartners(friends, [oldRoom])

  // then
  assert.deepEqual(
    partners.map(({ roomId, active }) => ({ roomId, active })),
    [
      { roomId: 20, active: false },
      { roomId: undefined, active: true },
    ],
  )
})

test('새 대화방이 생기면 고른 친구 줄을 그 대화방으로 찾고 옛 대화방과 섞지 않는다', () => {
  // given: 2번 회원과 옛 대화방 20번과 새 대화방 21번이 있다
  const room = { memberId: 2, nickname: '친구', unreadCount: 0, lastMessage }
  const partners = toChatPartners(
    [{ memberId: 2, nickname: '친구' }],
    [
      { ...room, roomId: 21, active: true },
      { ...room, roomId: 20, active: false },
    ],
  )

  // when & then
  assert.equal(
    findChatPartner(partners, { memberId: 2, roomId: undefined })?.roomId,
    21,
  )
  assert.equal(
    findChatPartner(partners, { memberId: 2, roomId: 20 })?.roomId,
    20,
  )
})

test('탈퇴한 상대는 이름 대신 탈퇴한 사용자로 보여 준다', () => {
  // given
  const rooms = [
    {
      roomId: 30,
      memberId: 3,
      nickname: null,
      unreadCount: 0,
      active: false,
      lastMessage,
    },
  ]

  // when
  const partners = toChatPartners([], rooms)

  // then
  assert.equal(partners[0].nickname, '탈퇴한 사용자')
})

test('모든 대화방의 안 읽은 메시지 수를 더하고 아직 받지 못했으면 0이다', () => {
  // given
  const rooms = [
    {
      roomId: 10,
      memberId: 1,
      nickname: '하나',
      unreadCount: 2,
      active: true,
      lastMessage,
    },
    {
      roomId: 20,
      memberId: 2,
      nickname: null,
      unreadCount: 3,
      active: false,
      lastMessage,
    },
  ]

  // when
  const count = countUnreadMessages(rooms)

  // then
  assert.equal(count, 5)
  assert.equal(countUnreadMessages(undefined), 0)
})
