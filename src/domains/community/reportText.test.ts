import assert from 'node:assert/strict'
import { test } from 'node:test'
import { toSanctionMessage } from './reportText.ts'

test('제재받은 적이 없으면 안내가 없다', () => {
  assert.equal(
    toSanctionMessage({ count: 0, type: null, suspendedUntil: null }),
    undefined,
  )
})

test('정지 중이면 풀리는 한국 시각을 알려 준다', () => {
  assert.equal(
    toSanctionMessage({
      count: 2,
      type: 'THREE_DAYS',
      suspendedUntil: '2027-01-02T14:05:09.123',
    }),
    '신고가 승인되어 1월 2일 14:05까지 글과 댓글을 쓸 수 없습니다.',
  )
})

test('정지 중이 아니면 다음에 받을 기간을 알려 준다', () => {
  assert.match(
    toSanctionMessage({ count: 1, type: 'WARNING', suspendedUntil: null }) ??
      '',
    /1번 받았습니다. 한 번 더 받으면 3일/,
  )
  assert.match(
    toSanctionMessage({ count: 2, type: 'THREE_DAYS', suspendedUntil: null }) ??
      '',
    /한 번 더 받으면 7일/,
  )
})
