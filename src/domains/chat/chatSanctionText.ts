import type { Sanction } from '../../api/report'

// 채팅 입력창 위에 보일 안내. 제재받은 적이 없으면 undefined
export function toChatSanctionMessage(sanction: Sanction): string | undefined {
  if (sanction.suspendedUntil !== null) {
    return `신고로 메시지가 가려져 ${toKoreanTime(sanction.suspendedUntil)}까지 채팅을 보낼 수 없습니다.`
  }
  if (sanction.count === 0) {
    return undefined
  }
  return sanction.type === 'WARNING'
    ? '신고로 메시지가 가려져 경고를 받았습니다. 경고를 받고 24시간 안에 또 가려지면 3일 동안 채팅을 보낼 수 없습니다.'
    : '신고로 채팅이 금지된 적이 있습니다. 메시지가 또 가려지면 7일 동안 채팅을 보낼 수 없습니다.'
}

// '2027-01-02T14:05:09' → '1월 2일 14:05'. 서버가 준 한국 시각을 그대로 보여 준다
function toKoreanTime(dateTime: string): string {
  const [date, time] = dateTime.split('T')
  const [, month, day] = date.split('-').map(Number)
  return `${month}월 ${day}일 ${time.slice(0, 5)}`
}
