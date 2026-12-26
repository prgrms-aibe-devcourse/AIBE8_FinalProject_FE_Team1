import { useEffect, useState } from 'react'
import { getChatMessages, type ChatMessage } from '../../api/chat'
import { toErrorMessage } from '../../api/client'

// 익명 전체 채팅의 최신 메시지 (#256). Codex 탭(CodexChat)이 쓴다.
// - messages: 오래된 순서. 아직 받는 중이면 undefined, 메시지가 없으면 빈 배열
// - errorMessage: 받지 못했을 때 보여 줄 문장
export function useChatMessages() {
  // [React] useState: 값이 바뀌면 이 훅을 쓰는 화면이 다시 그려진다
  const [messages, setMessages] = useState<ChatMessage[]>()
  const [errorMessage, setErrorMessage] = useState<string>()

  // [React] useEffect + []: 화면이 나타난 뒤 한 번 실행된다.
  // Codex 탭을 열 때마다 CodexChat이 새로 그려지므로 그때마다 다시 받는다
  useEffect(() => {
    getChatMessages()
      .then((page) => setMessages(page.items))
      .catch((error: unknown) => setErrorMessage(toErrorMessage(error)))
  }, [])

  return { messages, errorMessage }
}
