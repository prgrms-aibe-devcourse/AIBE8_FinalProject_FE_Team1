import type { SalarySetting, WorkRecord } from '../../api/salary'
import { HOLIDAYS } from './holidays.ts'

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/
const DATE_PATTERN = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/
const OVERTIME_RATE = 1.5

// 브라우저에 저장된 값이 월급을 계산할 수 있는 값인지 확인한다
export function isSalarySetting(value: unknown): value is SalarySetting {
  if (typeof value !== 'object' || value === null) {
    return false
  }
  const { annualSalary, workStartTime, workEndTime } =
    value as Partial<SalarySetting>
  return (
    typeof annualSalary === 'number' &&
    Number.isFinite(annualSalary) &&
    annualSalary > 0 &&
    typeof workStartTime === 'string' &&
    TIME_PATTERN.test(workStartTime) &&
    typeof workEndTime === 'string' &&
    TIME_PATTERN.test(workEndTime) &&
    // 자릿수가 같아서 글자 순서가 시각 순서와 같다
    workStartTime < workEndTime
  )
}

// 브라우저에 저장된 근무 기록이 쓸 수 있는 값인지 확인한다
export function isWorkRecordList(value: unknown): value is WorkRecord[] {
  return (
    Array.isArray(value) &&
    value.every(
      (item: Partial<WorkRecord> | null) =>
        typeof item?.workDate === 'string' &&
        DATE_PATTERN.test(item.workDate) &&
        (item.unpaidLeave === true
          ? item.startTime === null && item.endTime === null
          : typeof item.startTime === 'string' &&
            TIME_PATTERN.test(item.startTime) &&
            (item.endTime === null ||
              (typeof item.endTime === 'string' &&
                TIME_PATTERN.test(item.endTime)))),
    )
  )
}

// 지금까지 찬 오늘 월급(원). 야근은 넣지 않는다. 하루 월급(연봉 ÷ 12 ÷ 이번 달 근무일 수)이 근무 시간 동안 일정하게 찬다.
export function toEarnedToday(
  setting: SalarySetting,
  now: Date,
  records: WorkRecord[] = [],
): number {
  const dailySalary = setting.annualSalary / 12 / countWorkdays(now)
  return Math.floor(dailySalary * toWorkedRatio(setting, now, records))
}

// 이번 달 1일부터 지금까지 찬 월급(원) (#379). 야근은 넣지 않는다. 지난 근무일은 하루를 모두 일한 것으로 보고
// 무급휴가인 날만 뺀다 (#385)
export function toEarnedThisMonth(
  setting: SalarySetting,
  now: Date,
  records: WorkRecord[] = [],
): number {
  const today = toDateText(now)
  const unpaidDays = records.filter(
    ({ unpaidLeave, workDate }) =>
      unpaidLeave &&
      workDate.startsWith(today.slice(0, 7)) &&
      workDate < today &&
      !isDayOff(parseDate(workDate)),
  ).length
  const workedDays =
    countWorkdays(now, now.getDate() - 1) -
    unpaidDays +
    toWorkedRatio(setting, now, records)
  return Math.floor(
    (setting.annualSalary / 12) * (workedDays / countWorkdays(now)),
  )
}

// 달력에서 그 날짜에 적을 금액(원) (#383). 야근은 넣지 않는다. 쉬는 날과 앞으로 올 날은 undefined이고 무급휴가는 0이다
export function toEarnedOn(
  setting: SalarySetting,
  day: Date,
  now: Date,
  records: WorkRecord[] = [],
): number | undefined {
  const dateText = toDateText(day)
  const today = toDateText(now)
  if (isDayOff(day) || dateText > today) {
    return undefined
  }
  const dayEnd = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1)
  return dateText === today
    ? toEarnedToday(setting, now, records)
    : toEarnedToday(setting, new Date(dayEnd.getTime() - 1), records)
}

// 하루 기록에서 야근한 시간과 금액(원). 입력한 근무 시간을 벗어난 시간을 시급의 1.5배로 계산한다.
// 퇴근을 적지 않았으면 지금까지 일한 것으로 보고, 지난 날이면 자정까지로 본다. 쉬는 날과 무급휴가는 0이다
export function toOvertime(
  setting: SalarySetting,
  record: WorkRecord,
  now: Date,
): { ms: number; amount: number } {
  const day = parseDate(record.workDate)
  if (isDayOff(day) || record.startTime === null) {
    return { ms: 0, amount: 0 }
  }
  const baseStartMs = toTimeMs(day, setting.workStartTime)
  const baseEndMs = toTimeMs(day, setting.workEndTime)
  const startMs = toTimeMs(day, record.startTime)
  const endMs =
    record.endTime === null
      ? Math.min(new Date(day).setHours(24, 0, 0, 0), now.getTime())
      : toTimeMs(day, record.endTime)
  const earlyMs = Math.max(Math.min(endMs, baseStartMs) - startMs, 0)
  const lateMs = Math.max(endMs - Math.max(startMs, baseEndMs), 0)
  const ms = earlyMs + lateMs
  const salaryPerMs =
    setting.annualSalary / 12 / countWorkdays(day) / (baseEndMs - baseStartMs)
  return { ms, amount: Math.floor(salaryPerMs * OVERTIME_RATE * ms) }
}

// 내 컴퓨터 시각으로 '2026-12-31' 모양의 날짜를 만든다
export function toDateText(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

export function parseDate(dateText: string): Date {
  const [year, month, date] = dateText.split('-').map(Number)
  return new Date(year, month - 1, date)
}

// 주말이나 공휴일이면 true. 월급이 차지 않고 야근도 계산하지 않는다
export function isDayOff(date: Date): boolean {
  return (
    date.getDay() === 0 || date.getDay() === 6 || HOLIDAYS.has(toDateText(date))
  )
}

function toTimeMs(day: Date, time: string): number {
  const [hours, minutes] = time.split(':').map(Number)
  return new Date(day).setHours(hours, minutes, 0, 0)
}

// 오늘 근무 시간이 지난 비율. 출근 전과 쉬는 날과 무급휴가는 0이고 퇴근 뒤는 1이다
function toWorkedRatio(
  setting: SalarySetting,
  now: Date,
  records: WorkRecord[],
): number {
  const today = toDateText(now)
  const isUnpaid = records.some(
    ({ unpaidLeave, workDate }) => unpaidLeave && workDate === today,
  )
  if (isDayOff(now) || isUnpaid) {
    return 0
  }
  const startMs = toTimeMs(now, setting.workStartTime)
  const endMs = toTimeMs(now, setting.workEndTime)
  return Math.min(Math.max((now.getTime() - startMs) / (endMs - startMs), 0), 1)
}

// now가 있는 달의 1일부터 lastDate일까지 근무일 수. lastDate를 넘기지 않으면 그 달 전체를 센다
function countWorkdays(
  now: Date,
  // 다음 달의 0일은 이번 달의 마지막 날이다
  lastDate = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate(),
): number {
  const year = now.getFullYear()
  const month = now.getMonth()
  let count = 0
  for (let date = 1; date <= lastDate; date += 1) {
    if (!isDayOff(new Date(year, month, date))) {
      count += 1
    }
  }
  return count
}
