import assert from 'node:assert/strict'
import { test } from 'node:test'
import { toDateLine, toTimeLine } from './friendChatLines.ts'

const message = (senderId: number, createdAt: string) => ({
  senderId,
  createdAt,
})

test('첫 메시지와 날짜가 바뀐 메시지에만 날짜를 적는다', () => {
  // given
  const first = message(1, '2026-12-28T23:59:00')
  const nextDay = message(1, '2026-12-29T00:01:00')
  const sameDay = message(2, '2026-12-29T09:00:00')

  // when, then
  assert.equal(toDateLine(first, undefined), 'Mon, Dec 28')
  assert.equal(toDateLine(nextDay, first), 'Tue, Dec 29')
  assert.equal(toDateLine(sameDay, nextDay), undefined)
})

test('같은 사람이 같은 분에 이어 보낸 메시지에는 시각을 적지 않는다', () => {
  // given
  const first = message(1, '2026-12-29T13:03:01.123456')
  const sameMinute = message(1, '2026-12-29T13:03:59')
  const otherSender = message(2, '2026-12-29T13:03:59')
  const nextMinute = message(1, '2026-12-29T13:04:00')

  // when, then
  assert.match(toTimeLine(first, undefined) ?? '', /^1:03\sPM$/)
  assert.equal(toTimeLine(sameMinute, first), undefined)
  assert.match(toTimeLine(otherSender, first) ?? '', /^1:03\sPM$/)
  assert.match(toTimeLine(nextMinute, first) ?? '', /^1:04\sPM$/)
})

test('회원 번호가 없는 익명 메시지는 이름으로 같은 사람인지 가린다', () => {
  // given
  const anonymous = (nickname: string, createdAt: string) => ({
    nickname,
    createdAt,
  })
  const first = anonymous('졸린 자바', '2026-12-29T13:03:01')
  const sameName = anonymous('졸린 자바', '2026-12-29T13:03:59')
  const otherName = anonymous('배고픈 커밋', '2026-12-29T13:03:59')

  // when, then
  assert.match(toTimeLine(first, undefined) ?? '', /^1:03\sPM$/)
  assert.equal(toTimeLine(sameName, first), undefined)
  assert.match(toTimeLine(otherName, first) ?? '', /^1:03\sPM$/)
})
