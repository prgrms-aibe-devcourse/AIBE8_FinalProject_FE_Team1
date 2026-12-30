import assert from 'node:assert/strict'
import { test } from 'node:test'
import { findLastReceivedId } from './lastReceivedId.ts'

test('화면에서 본 메시지까지만 상대에게 받은 마지막 메시지를 찾는다', () => {
  // given
  const me = 1
  const friend = 2
  const messages = [
    { id: 10, senderId: friend },
    { id: 11, senderId: me },
    { id: 12, senderId: friend },
  ]

  // when, then
  assert.equal(findLastReceivedId(messages, friend), 12)
  assert.equal(findLastReceivedId(messages, friend, 11), 10)
  assert.equal(findLastReceivedId(messages, friend, 9), undefined)
})
