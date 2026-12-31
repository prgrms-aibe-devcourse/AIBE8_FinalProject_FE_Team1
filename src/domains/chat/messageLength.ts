// 서버가 받는 메시지의 최대 글자 수 (#368)
export const MAX_MESSAGE_LENGTH = 300

// 앞뒤 공백을 뺀 글자 수. 서버처럼 이모지 하나를 한 글자로 세려고 length 대신 펼쳐서 센다
export function countMessageLength(content: string): number {
  return [...content.trim()].length
}

export function isTooLong(content: string): boolean {
  return countMessageLength(content) > MAX_MESSAGE_LENGTH
}
