import assert from 'node:assert/strict'
import { test } from 'node:test'
import { countUnreadMessages, toChatPartners } from './chatPartners.ts'

test('대화방을 먼저 놓고 아직 대화하지 않은 친구를 그 아래에 놓는다', () => {
  // given: 3번과는 친구를 끊었고 1번과는 아직 대화하지 않았다
  const friends = [
    { memberId: 1, nickname: '새친구' },
    { memberId: 2, nickname: '친구' },
  ]
  const rooms = [
    { memberId: 3, nickname: '끊은친구', unreadCount: 0 },
    { memberId: 2, nickname: '친구', unreadCount: 5 },
  ]

  // when
  const partners = toChatPartners(friends, rooms)

  // then
  assert.deepEqual(partners, [
    { memberId: 3, nickname: '끊은친구', unreadCount: 0, hasRoom: true },
    { memberId: 2, nickname: '친구', unreadCount: 5, hasRoom: true },
    { memberId: 1, nickname: '새친구', unreadCount: 0, hasRoom: false },
  ])
})

test('탈퇴한 상대는 이름 대신 탈퇴한 사용자로 보여 준다', () => {
  // given
  const rooms = [{ memberId: 3, nickname: null, unreadCount: 0 }]

  // when
  const partners = toChatPartners([], rooms)

  // then
  assert.equal(partners[0].nickname, '탈퇴한 사용자')
})

test('모든 대화방의 안 읽은 메시지 수를 더하고 아직 받지 못했으면 0이다', () => {
  // given
  const rooms = [
    { memberId: 1, nickname: '하나', unreadCount: 2 },
    { memberId: 2, nickname: null, unreadCount: 3 },
  ]

  // when
  const count = countUnreadMessages(rooms)

  // then
  assert.equal(count, 5)
  assert.equal(countUnreadMessages(undefined), 0)
})
