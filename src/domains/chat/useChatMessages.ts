import { useEffect, useState } from 'react'
import {
  getChatMessages,
  sendChatMessage,
  type ChatMessage,
} from '../../api/chat'
import { toErrorMessage } from '../../api/client'

// 익명 전체 채팅의 최신 메시지 (#256). Codex 탭(CodexChat)이 쓴다.
// - messages: 오래된 순서. 아직 받는 중이면 undefined, 메시지가 없으면 빈 배열
// - errorMessage: 받지 못했을 때 보여 줄 문장
// - sendMessage: 메시지를 보내고 목록 맨 뒤에 붙인다. 실패하면 에러를 던진다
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

  const sendMessage = async (content: string) => {
    const sent = await sendChatMessage(content)
    // [React] set 함수에 함수를 넘기면 응답을 기다리는 동안 바뀐 최신 목록(current)에 붙인다
    setMessages((current = []) => [...current, sent])
  }

  return { messages, errorMessage, sendMessage }
}
