import type { SalarySetting, WorkRecord } from '../api/salary'
import {
  parseDate,
  toDateText,
  toEarnedOn,
  toOvertime,
} from '../domains/salary/earnedToday'
import styles from './SalaryCalendar.module.css'
import { toDayLabel } from './toDayLabel'

const DAY_LABELS = ['일', '월', '화', '수', '목', '금', '토']

type SalaryCalendarProps = {
  setting: SalarySetting
  records: WorkRecord[]
  // 보여 줄 달. '2026-12' 모양이다
  month: string
  now: Date
  // 고른 날짜. '2026-12-31' 모양이다
  selected: string
  onSelect: (workDate: string) => void
}

// 날짜마다 그날 쌓인 금액과 야근 금액을 적은 한 달 달력 (#383)
export function SalaryCalendar({
  setting,
  records,
  month,
  now,
  selected,
  onSelect,
}: SalaryCalendarProps) {
  const today = toDateText(now)
  const firstDay = parseDate(`${month}-01`)
  // 다음 달의 0일은 이번 달의 마지막 날이다
  const dateCount = new Date(
    firstDay.getFullYear(),
    firstDay.getMonth() + 1,
    0,
  ).getDate()

  return (
    <div className={styles.calendar}>
      {DAY_LABELS.map((label) => (
        <span key={label} className={styles.dayLabel} aria-hidden="true">
          {label}
        </span>
      ))}
      {/* [React] map: 날짜마다 버튼 하나를 그린다 */}
      {Array.from({ length: dateCount }, (_, index) => {
        const workDate = `${month}-${String(index + 1).padStart(2, '0')}`
        const record = records.find((item) => item.workDate === workDate)
        const earned = toEarnedOn(setting, parseDate(workDate), now, records)
        const overtime = record ? toOvertime(setting, record, now).amount : 0
        return (
          <button
            key={workDate}
            type="button"
            className={[
              styles.day,
              earned !== undefined && styles.workday,
              workDate === today && styles.today,
              workDate === selected && styles.selected,
            ]
              .filter(Boolean)
              .join(' ')}
            // 1일을 그 요일의 칸에 놓는다. 나머지는 차례로 이어진다
            style={
              index === 0
                ? { gridColumnStart: firstDay.getDay() + 1 }
                : undefined
            }
            disabled={workDate > today}
            aria-label={
              record?.unpaidLeave
                ? `${toDayLabel(workDate)} 무급휴가`
                : toCellLabel(workDate, earned, overtime)
            }
            aria-pressed={workDate === selected}
            aria-current={workDate === today ? 'date' : undefined}
            onClick={() => onSelect(workDate)}
          >
            <span className={styles.date}>{index + 1}</span>
            {earned !== undefined && (
              <span>
                {record?.unpaidLeave ? '무급' : toShortAmount(earned)}
              </span>
            )}
            {overtime > 0 && (
              <span className={styles.overtime}>
                +{toShortAmount(overtime)}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}

// 화면 낭독기가 읽을 이름. 칸에는 줄인 금액만 있어서 전체 금액을 넣는다
function toCellLabel(
  workDate: string,
  earned: number | undefined,
  overtime: number,
): string {
  return [
    toDayLabel(workDate),
    earned !== undefined && `₩${earned.toLocaleString('ko-KR')}`,
    overtime > 0 && `야근 ₩${overtime.toLocaleString('ko-KR')}`,
  ]
    .filter(Boolean)
    .join(' ')
}

// 칸이 좁아서 만 원 단위로 줄인다. 예) 189,393 → 18.9만
function toShortAmount(amount: number): string {
  return `${(amount / 10_000).toFixed(1)}만`
}
