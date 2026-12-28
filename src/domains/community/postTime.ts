const MINUTE_MS = 60_000
const HOUR_MS = 60 * MINUTE_MS
const DAY_MS = 24 * HOUR_MS
const DAYS_IN_WEEK = 7

// 글을 쓴 시각을 이슈 목록처럼 바꾼다: just now · 12m ago · 3h ago · 2d ago, 일주일이 지나면 날짜(2026-12-20)
export function formatPostTime(createdAt: string, now: Date): string {
  // 서버 시각에는 시간대가 없어서 한국 시각이라고 붙여 읽는다
  const elapsedMs = now.getTime() - new Date(`${createdAt}+09:00`).getTime()
  if (elapsedMs < MINUTE_MS) {
    return 'just now'
  }
  if (elapsedMs < HOUR_MS) {
    return `${Math.floor(elapsedMs / MINUTE_MS)}m ago`
  }
  if (elapsedMs < DAY_MS) {
    return `${Math.floor(elapsedMs / HOUR_MS)}h ago`
  }
  if (elapsedMs < DAYS_IN_WEEK * DAY_MS) {
    return `${Math.floor(elapsedMs / DAY_MS)}d ago`
  }
  return createdAt.slice(0, 'yyyy-MM-dd'.length)
}
