import type { ChatMessage } from '../../api/chat'

const MAX_GAP_MS = 10 * 60 * 1000

// 이어진 메시지를 Codex 답변 하나처럼 묶는다. messages는 오래된 순서다.
// 바로 앞 메시지와 10분 넘게 떨어지거나 날짜가 바뀌면 새 묶음을 시작한다.
// 날짜로도 나누는 이유: 묶음 위에 날짜를 하나만 적고, 익명 이름도 날마다 바뀐다
export function groupChatMessages(messages: ChatMessage[]): ChatMessage[][] {
  const groups: ChatMessage[][] = []
  for (const message of messages) {
    const lastGroup = groups.at(-1)
    const previous = lastGroup?.at(-1)
    if (
      lastGroup === undefined ||
      previous === undefined ||
      toDate(previous) !== toDate(message) ||
      toMilliseconds(message) - toMilliseconds(previous) > MAX_GAP_MS
    ) {
      groups.push([message])
    } else {
      lastGroup.push(message)
    }
  }
  return groups
}

// 묶음 위에 적는 글. 첫 메시지부터 마지막 메시지까지 걸린 시간이다 (예: Worked for 5m).
// today: 한국 날짜 (예: 2026-12-26). 오늘이 아닌 묶음에는 날짜를 붙인다
export function toWorkedForText(group: ChatMessage[], today: string): string {
  const first = group[0]
  const last = group[group.length - 1]
  const seconds = Math.floor(
    (toMilliseconds(last) - toMilliseconds(first)) / 1000,
  )
  const workedFor = `Worked for ${toDurationText(seconds)}`
  const date = toDate(first)
  return date === today ? workedFor : `${workedFor} · ${date.slice(5)}`
}

function toDurationText(seconds: number): string {
  if (seconds === 0) {
    return 'a while'
  }
  if (seconds < 60) {
    return `${seconds}s`
  }
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) {
    return `${minutes}m`
  }
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`
}

function toDate(message: ChatMessage): string {
  return message.createdAt.slice(0, 10)
}

// 서버 시각에 시간대 표시가 없어서 한국 시각이라고 붙여 준다
function toMilliseconds(message: ChatMessage): number {
  return Date.parse(`${message.createdAt}+09:00`)
}
