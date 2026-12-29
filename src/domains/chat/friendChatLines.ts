type SentMessage = {
  // 익명 전체 채팅의 메시지에는 회원 번호가 없다. 익명 이름은 같은 날에 겹치지 않아서 이름으로 사람을 가린다
  senderId?: number
  nickname?: string | null
  createdAt: string
}

// 메시지 앞에 넣을 날짜 (예: Tue, Dec 29). 앞 메시지(previous)와 날짜가 같으면 undefined다.
// 첫 메시지는 앞 메시지가 없으므로 늘 날짜를 적는다
export function toDateLine(
  message: SentMessage,
  previous: SentMessage | undefined,
): string | undefined {
  if (previous?.createdAt.slice(0, 10) === message.createdAt.slice(0, 10)) {
    return undefined
  }
  return toDate(message).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    timeZone: 'Asia/Seoul',
  })
}

// 메시지 위에 적는 시각 (예: 1:03 PM). 같은 사람이 같은 분에 이어 보낸 메시지면 undefined다
export function toTimeLine(
  message: SentMessage,
  previous: SentMessage | undefined,
): string | undefined {
  if (
    previous !== undefined &&
    previous.senderId === message.senderId &&
    previous.nickname === message.nickname &&
    previous.createdAt.slice(0, 16) === message.createdAt.slice(0, 16)
  ) {
    return undefined
  }
  return toDate(message).toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'Asia/Seoul',
  })
}

// 서버 시각에 시간대 표시가 없어서 한국 시각이라고 붙여 준다
function toDate(message: SentMessage): Date {
  return new Date(`${message.createdAt}+09:00`)
}
