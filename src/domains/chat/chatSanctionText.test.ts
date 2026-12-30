import assert from 'node:assert/strict'
import { test } from 'node:test'
import { toChatSanctionMessage } from './chatSanctionText.ts'

test('제재가 없으면 안내가 없다', () => {
  assert.equal(
    toChatSanctionMessage({ count: 0, type: null, suspendedUntil: null }),
    undefined,
  )
})

test('금지 중이면 언제까지 보낼 수 없는지 알려 준다', () => {
  // given
  const suspendedUntil = '2027-01-02T14:05:09.123456'
  // when
  const message = toChatSanctionMessage({
    count: 2,
    type: 'THREE_DAYS',
    suspendedUntil,
  })
  // then
  assert.match(message ?? '', /1월 2일 14:05까지/)
})

test('다음에 받을 금지 기간을 단계에 맞게 알려 준다', () => {
  assert.match(
    toChatSanctionMessage({
      count: 1,
      type: 'WARNING',
      suspendedUntil: null,
    }) ?? '',
    /3일 동안/,
  )
  assert.match(
    toChatSanctionMessage({
      count: 2,
      type: 'THREE_DAYS',
      suspendedUntil: null,
    }) ?? '',
    /7일 동안/,
  )
})
