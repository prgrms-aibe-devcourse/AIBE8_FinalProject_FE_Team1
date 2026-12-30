import { parseDate } from '../domains/salary/earnedToday'

const DAY_LABELS = ['일', '월', '화', '수', '목', '금', '토']

// '2026-12-30' → '12월 30일 (수)'
export function toDayLabel(workDate: string): string {
  const date = parseDate(workDate)
  return `${date.getMonth() + 1}월 ${date.getDate()}일 (${DAY_LABELS[date.getDay()]})`
}
