import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { ChatMessage } from '../../api/chat'
import { groupChatMessages, toWorkedForText } from './chatMessageGroups.ts'

function messageAt(createdAt: string): ChatMessage {
  return { id: 1, nickname: '졸린 자바', content: '안녕하세요', createdAt }
}

function groupSizes(...times: string[]): number[] {
  return groupChatMessages(times.map(messageAt)).map((group) => group.length)
}

test('메시지가 없으면 묶음도 없다', () => {
  assert.deepEqual(groupChatMessages([]), [])
})

test('10분 간격까지는 한 묶음이고 10분을 넘으면 나뉜다', () => {
  assert.deepEqual(
    groupSizes(
      '2026-12-26T09:00:00',
      '2026-12-26T09:10:00',
      '2026-12-26T09:20:01',
    ),
    [2, 1],
  )
})

test('간격은 묶음의 첫 메시지가 아니라 바로 앞 메시지부터 잰다', () => {
  assert.deepEqual(
    groupSizes(
      '2026-12-26T09:00:00',
      '2026-12-26T09:08:00',
      '2026-12-26T09:16:00',
    ),
    [3],
  )
})

test('날짜가 바뀌면 간격이 짧아도 나뉜다', () => {
  assert.deepEqual(
    groupSizes('2026-12-25T23:58:00', '2026-12-26T00:02:00'),
    [1, 1],
  )
})

test('걸린 시간을 초와 분과 시간으로 적는다', () => {
  // given
  const today = '2026-12-26'
  const workedFor = (first: string, last: string) =>
    toWorkedForText(
      [messageAt(`${today}T${first}`), messageAt(`${today}T${last}`)],
      today,
    )

  // when & then
  assert.equal(workedFor('11:42:00', '11:42:40'), 'Worked for 40s')
  assert.equal(workedFor('09:12:00', '09:17:00'), 'Worked for 5m')
  assert.equal(workedFor('09:00:00', '10:05:00'), 'Worked for 1h 5m')
})

test('메시지가 하나면 걸린 시간 대신 a while로 적는다', () => {
  assert.equal(
    toWorkedForText([messageAt('2026-12-26T20:00:00')], '2026-12-26'),
    'Worked for a while',
  )
})

test('오늘이 아닌 묶음에는 날짜를 붙인다', () => {
  assert.equal(
    toWorkedForText([messageAt('2026-12-25T23:58:00')], '2026-12-26'),
    'Worked for a while · 12-25',
  )
})
