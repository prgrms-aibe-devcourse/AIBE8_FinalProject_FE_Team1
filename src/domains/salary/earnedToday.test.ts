import assert from 'node:assert/strict'
import { test } from 'node:test'
import { isSalarySetting, toEarnedToday } from './earnedToday.ts'

// 2026년 12월은 평일이 23일이라 하루 월급이 100,000원이다
const setting = {
  annualSalary: 27_600_000,
  workStartTime: '09:00',
  workEndTime: '18:00',
}

test('근무 시간이 지난 만큼 찬다', () => {
  // given: 12월 30일은 수요일이다
  const halfway = new Date(2026, 11, 30, 13, 30)

  // when
  const earned = toEarnedToday(setting, halfway)

  // then
  assert.equal(earned, 50_000)
  assert.ok(toEarnedToday(setting, new Date(2026, 11, 30, 13, 30, 1)) > earned)
})

test('출근 전에는 0원이고 퇴근 뒤에는 하루 월급에서 멈춘다', () => {
  assert.equal(toEarnedToday(setting, new Date(2026, 11, 30, 8, 59, 59)), 0)
  assert.equal(toEarnedToday(setting, new Date(2026, 11, 30, 18, 0)), 100_000)
  assert.equal(toEarnedToday(setting, new Date(2026, 11, 30, 23, 0)), 100_000)
})

test('주말에는 0원이다', () => {
  // given: 12월 26일은 토요일이고 27일은 일요일이다
  assert.equal(toEarnedToday(setting, new Date(2026, 11, 26, 13, 30)), 0)
  assert.equal(toEarnedToday(setting, new Date(2026, 11, 27, 13, 30)), 0)
})

test('계산할 수 없는 저장 값은 쓰지 않는다', () => {
  assert.equal(isSalarySetting(setting), true)
  assert.equal(isSalarySetting(null), false)
  assert.equal(isSalarySetting({ ...setting, annualSalary: 0 }), false)
  assert.equal(isSalarySetting({ ...setting, workStartTime: '9시' }), false)
  assert.equal(isSalarySetting({ ...setting, workEndTime: '09:00' }), false)
})
