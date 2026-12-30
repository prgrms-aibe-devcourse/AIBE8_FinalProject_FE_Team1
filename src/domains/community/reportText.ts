import type { ReportReason, Sanction, SanctionType } from '../../api/report'

// 신고 이유를 화면에 보일 글자. 신고 창은 이 순서대로 보여 준다
export const REPORT_REASON_LABELS: Record<ReportReason, string> = {
  ABUSE: '욕설·비방',
  OBSCENE: '음란물',
  POLITICAL: '정치',
  SPAM: '도배·광고',
  PRIVACY: '개인정보 노출',
  COPYRIGHT: '저작권 침해',
  ETC: '기타',
}

export const REPORT_REASONS = Object.keys(
  REPORT_REASON_LABELS,
) as ReportReason[]

export const SANCTION_LABELS: Record<SanctionType, string> = {
  WARNING: '경고',
  THREE_DAYS: '3일 글쓰기 정지',
  SEVEN_DAYS: '7일 글쓰기 정지',
}

// 글쓰는 곳에 보일 안내. 제재받은 적이 없으면 undefined
export function toSanctionMessage(sanction: Sanction): string | undefined {
  if (sanction.count === 0) {
    return undefined
  }
  if (sanction.suspendedUntil !== null) {
    return `신고가 승인되어 ${toKoreanTime(sanction.suspendedUntil)}까지 글과 댓글을 쓸 수 없습니다.`
  }
  const nextDays = sanction.type === 'WARNING' ? 3 : 7
  return `신고가 승인되어 제재를 ${sanction.count}번 받았습니다. 한 번 더 받으면 ${nextDays}일 동안 글과 댓글을 쓸 수 없습니다.`
}

// '2027-01-02T14:05:09' → '1월 2일 14:05'. 서버가 준 한국 시각을 그대로 보여 준다
function toKoreanTime(dateTime: string): string {
  const [date, time] = dateTime.split('T')
  const [, month, day] = date.split('-').map(Number)
  return `${month}월 ${day}일 ${time.slice(0, 5)}`
}
