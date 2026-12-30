import type { SalarySetting } from '../../api/salary'

const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/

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

// 지금까지 찬 오늘 월급(원). 하루 월급(연봉 ÷ 12 ÷ 이번 달 평일 수)이 근무 시간 동안 일정하게 찬다.
// shortcut: 공휴일도 평일로 계산한다, 공휴일을 빼 달라는 요청이 오면 공휴일 목록을 넣는다
export function toEarnedToday(setting: SalarySetting, now: Date): number {
  if (isWeekend(now)) {
    return 0
  }
  const startMs = toTimeMs(now, setting.workStartTime)
  const endMs = toTimeMs(now, setting.workEndTime)
  const workedRatio = (now.getTime() - startMs) / (endMs - startMs)
  const dailySalary = setting.annualSalary / 12 / countWeekdays(now)
  return Math.floor(dailySalary * Math.min(Math.max(workedRatio, 0), 1))
}

function isWeekend(date: Date): boolean {
  return date.getDay() === 0 || date.getDay() === 6
}

function toTimeMs(day: Date, time: string): number {
  const [hours, minutes] = time.split(':').map(Number)
  return new Date(day).setHours(hours, minutes, 0, 0)
}

function countWeekdays(now: Date): number {
  const year = now.getFullYear()
  const month = now.getMonth()
  // 다음 달의 0일은 이번 달의 마지막 날이다
  const lastDate = new Date(year, month + 1, 0).getDate()
  let count = 0
  for (let date = 1; date <= lastDate; date += 1) {
    if (!isWeekend(new Date(year, month, date))) {
      count += 1
    }
  }
  return count
}
