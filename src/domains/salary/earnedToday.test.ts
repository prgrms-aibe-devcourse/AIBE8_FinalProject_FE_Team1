import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  isSalarySetting,
  isWorkRecordList,
  toEarnedOn,
  toEarnedThisMonth,
  toEarnedToday,
  toOvertime,
} from './earnedToday.ts'

// 2026년 12월은 성탄절을 뺀 평일이 22일이라 하루 월급이 100,000원이다
const setting = {
  annualSalary: 26_400_000,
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

test('이번 달 금액은 지난 평일을 모두 더하고 오늘은 찬 만큼 더한다', () => {
  // given: 12월 30일 전에 일하는 날이 20일 있다. 1일은 화요일이다
  assert.equal(
    toEarnedThisMonth(setting, new Date(2026, 11, 30, 13, 30)),
    2_050_000,
  )
  assert.equal(toEarnedThisMonth(setting, new Date(2026, 11, 1, 8, 0)), 0)
})

test('이번 달 금액은 주말에 늘지 않는다', () => {
  // given: 12월 26일은 토요일이고 그 전에 일하는 날이 18일이다
  assert.equal(
    toEarnedThisMonth(setting, new Date(2026, 11, 26, 0, 0)),
    1_800_000,
  )
  assert.equal(
    toEarnedThisMonth(setting, new Date(2026, 11, 27, 23, 0)),
    1_800_000,
  )
})

test('공휴일과 대체공휴일은 주말처럼 쉬는 날이다', () => {
  // given: 2026년 12월 25일은 성탄절이고 2027년 12월 27일은 성탄절 대체공휴일이다
  const christmas = new Date(2026, 11, 25, 13, 30)
  const substitute = new Date(2027, 11, 27, 13, 30)
  const overtime = {
    workDate: '2026-12-25',
    startTime: '09:00',
    endTime: '21:00',
  }

  // when & then
  assert.equal(toEarnedToday(setting, christmas), 0)
  assert.equal(toEarnedThisMonth(setting, christmas), 1_800_000)
  assert.equal(toEarnedToday(setting, substitute), 0)
  assert.equal(toOvertime(setting, overtime, nextDay).amount, 0)
})

test('달력에는 지난 근무일의 하루 금액과 오늘 찬 금액만 적는다', () => {
  // given: 12월 30일(수) 13시 30분이다
  const now = new Date(2026, 11, 30, 13, 30)
  const earnedOn = (month: number, date: number) =>
    toEarnedOn(setting, new Date(2026, month - 1, date), now)

  // when & then
  assert.equal(earnedOn(12, 29), 100_000)
  assert.equal(earnedOn(12, 30), 50_000)
  assert.equal(earnedOn(12, 31), undefined)
  assert.equal(earnedOn(12, 25), undefined)
  // 11월은 근무일이 21일이다
  assert.equal(earnedOn(11, 30), Math.floor(2_200_000 / 21))
})

test('무급휴가인 날은 이번 달 금액에서 하루만 빠진다', () => {
  // given: 12월 10일(목)은 무급휴가이고 일요일인 13일에도 잘못 적혀 있다
  const leave = (workDate: string) => ({
    workDate,
    startTime: null,
    endTime: null,
    unpaidLeave: true,
  })
  const records = [leave('2026-12-10'), leave('2026-12-13')]
  const monthEnd = new Date(2026, 11, 31, 18, 0)

  // when & then
  assert.equal(toEarnedThisMonth(setting, monthEnd, records), 2_100_000)
  assert.equal(
    toEarnedOn(setting, new Date(2026, 11, 10), monthEnd, records),
    0,
  )
  assert.equal(
    toEarnedOn(setting, new Date(2026, 11, 11), monthEnd, records),
    100_000,
  )
  assert.equal(toOvertime(setting, records[0], monthEnd).amount, 0)
  assert.equal(isWorkRecordList(records), true)
})

test('오늘이 무급휴가면 오늘 금액이 차지 않는다', () => {
  // given
  const now = new Date(2026, 11, 30, 13, 30)
  const records = [
    {
      workDate: '2026-12-30',
      startTime: null,
      endTime: null,
      unpaidLeave: true,
    },
  ]

  // when & then
  assert.equal(toEarnedToday(setting, now, records), 0)
  assert.equal(toEarnedThisMonth(setting, now, records), 2_000_000)
})

test('공휴일 목록에 없는 해는 주말만 뺀다', () => {
  // given: 2028년 12월은 성탄절(월요일)을 포함한 평일이 21일이다
  assert.equal(
    toEarnedToday(setting, new Date(2028, 11, 25, 18, 0)),
    Math.floor(2_200_000 / 21),
  )
})

test('마지막 평일에 퇴근하면 이번 달 금액이 한 달 월급과 같다', () => {
  assert.equal(
    toEarnedThisMonth(setting, new Date(2026, 11, 31, 18, 0)),
    2_200_000,
  )
})

test('계산할 수 없는 저장 값은 쓰지 않는다', () => {
  assert.equal(isSalarySetting(setting), true)
  assert.equal(isSalarySetting(null), false)
  assert.equal(isSalarySetting({ ...setting, annualSalary: 0 }), false)
  assert.equal(isSalarySetting({ ...setting, workStartTime: '9시' }), false)
  assert.equal(isSalarySetting({ ...setting, workEndTime: '09:00' }), false)
})

const HOUR = 60 * 60 * 1000
// 하루 월급 100,000원을 9시간으로 나눈 시급의 1.5배
const OVERTIME_PER_HOUR = (100_000 / 9) * 1.5
const nextDay = new Date(2026, 11, 31, 12, 0)

test('근무 시간보다 일찍 시작하고 늦게 끝낸 시간을 1.5배로 계산한다', () => {
  // given: 1시간 일찍 출근하고 3시간 늦게 퇴근했다
  const record = {
    workDate: '2026-12-30',
    startTime: '08:00',
    endTime: '21:00',
  }

  // when
  const overtime = toOvertime(setting, record, nextDay)

  // then
  assert.equal(overtime.ms, 4 * HOUR)
  assert.equal(overtime.amount, Math.floor(OVERTIME_PER_HOUR * 4))
})

test('일하는 중이면 입력한 퇴근 시각부터 지금까지 계산한다', () => {
  // given
  const record = { workDate: '2026-12-30', startTime: '09:00', endTime: null }

  // when
  const before = toOvertime(setting, record, new Date(2026, 11, 30, 17, 0))
  const now = toOvertime(setting, record, new Date(2026, 11, 30, 19, 30))
  const forgotten = toOvertime(setting, record, nextDay)

  // then: 퇴근을 적지 않은 지난 날은 자정까지로 본다
  assert.equal(before.ms, 0)
  assert.equal(now.ms, 1.5 * HOUR)
  assert.equal(forgotten.ms, 6 * HOUR)
})

test('퇴근한 뒤에 다시 시작했으면 시작한 시각부터 계산한다', () => {
  const record = {
    workDate: '2026-12-30',
    startTime: '20:00',
    endTime: '22:00',
  }
  assert.equal(toOvertime(setting, record, nextDay).ms, 2 * HOUR)
})

test('퇴근을 적으면 지금 시각과 상관없이 금액이 고정된다', () => {
  // given: 20:10:20에 눌러 20:11로 저장했다
  const record = {
    workDate: '2026-12-30',
    startTime: '09:00',
    endTime: '20:11',
  }

  // when
  const pressed = toOvertime(
    setting,
    record,
    new Date(2026, 11, 30, 20, 10, 20),
  )

  // then
  assert.deepEqual(pressed, toOvertime(setting, record, nextDay))
})

test('주말과 근무 시간 안에서만 일한 날은 야근이 없다', () => {
  const inside = { startTime: '10:00', endTime: '17:00' }
  assert.equal(
    toOvertime(setting, { workDate: '2026-12-30', ...inside }, nextDay).ms,
    0,
  )
  assert.equal(
    toOvertime(
      setting,
      { workDate: '2026-12-26', startTime: '09:00', endTime: '23:00' },
      nextDay,
    ).ms,
    0,
  )
})

test('쓸 수 없는 근무 기록은 불러오지 않는다', () => {
  const record = { workDate: '2026-12-30', startTime: '09:00', endTime: null }
  assert.equal(isWorkRecordList([record]), true)
  assert.equal(isWorkRecordList([null]), false)
  assert.equal(isWorkRecordList([{ ...record, startTime: null }]), false)
  assert.equal(isWorkRecordList([{ ...record, workDate: '어제' }]), false)
  assert.equal(isWorkRecordList([{ ...record, endTime: undefined }]), false)
})
