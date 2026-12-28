import assert from 'node:assert/strict'
import { test } from 'node:test'
import { formatPostTime } from './postTime.ts'

const NOW = new Date('2026-12-28T22:00:00+09:00')

test('글을 쓴 지 얼마나 지났는지 보여 준다', () => {
  assert.equal(formatPostTime('2026-12-28T21:59:01.123456', NOW), 'just now')
  assert.equal(formatPostTime('2026-12-28T21:59:00', NOW), '1m ago')
  assert.equal(formatPostTime('2026-12-28T21:00:00', NOW), '1h ago')
  assert.equal(formatPostTime('2026-12-27T22:00:00', NOW), '1d ago')
})

test('일주일이 지나면 날짜를 보여 준다', () => {
  assert.equal(formatPostTime('2026-12-21T22:00:01', NOW), '6d ago')
  assert.equal(formatPostTime('2026-12-21T22:00:00', NOW), '2026-12-21')
})

test('내 컴퓨터 시계가 서버보다 느려도 음수가 나오지 않는다', () => {
  assert.equal(formatPostTime('2026-12-28T22:00:30', NOW), 'just now')
})
