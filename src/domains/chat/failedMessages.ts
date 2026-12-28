import type { ChatMessage } from '../../api/chat'

// 서버가 받지 못해 화면에만 있는 메시지 (#265)
export type FailedMessage = {
  // 화면에서 구분하려고 만든 값. 서버의 메시지 id가 아니다
  key: string
  content: string
  // 실패 표시에 적을 문장
  reason: string
  // 처음 보낼 때 목록에 있던 마지막 메시지의 id. 메시지가 없었으면 0
  lastMessageId: number
}

// 정말 서버가 받지 못한 메시지만 남긴다.
// 서버가 저장한 뒤 응답만 끊기면 실패로 알지만 메시지는 실시간 받기나 조회로 들어온다.
// 보낸 뒤에 들어온 메시지 가운데 내 이름으로 된 같은 글이 있으면 서버가 받은 것이다.
// 익명 이름은 같은 날 다른 계정과 겹치지 않는다
export function toUndelivered(
  failedMessages: FailedMessage[],
  messages: ChatMessage[],
  nickname: string | undefined,
): FailedMessage[] {
  return failedMessages.filter(
    (failed) =>
      !messages.some(
        (message) =>
          message.id > failed.lastMessageId &&
          message.nickname === nickname &&
          message.content === failed.content,
      ),
  )
}
