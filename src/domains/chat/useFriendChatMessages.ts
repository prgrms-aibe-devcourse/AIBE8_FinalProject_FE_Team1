import { useEffect, useState } from 'react'
import { getFriendChatMessages, type FriendChatMessage } from '../../api/chat'
import { toErrorMessage } from '../../api/client'

// 친구 한 명과 나눈 최신 1:1 메시지 50개 (#293). Claude Code 탭(ClaudeCodeChat)이 쓴다.
// - messages: 오래된 순서. 아직 받는 중이면 undefined, 나눈 대화가 없으면 빈 배열
// - errorMessage: 받지 못했을 때 보여 줄 문장
export function useFriendChatMessages(friendId: number) {
  // [React] useState: 값이 바뀌면 이 훅을 쓰는 화면이 다시 그려진다
  const [messages, setMessages] = useState<FriendChatMessage[]>()
  const [errorMessage, setErrorMessage] = useState<string>()

  // [React] useEffect + [friendId]: 화면이 나타난 뒤, 그리고 친구가 바뀔 때마다 실행된다
  useEffect(() => {
    // 응답을 기다리는 사이에 친구가 바뀌었으면 앞 친구의 결과를 버린다
    let isCancelled = false
    getFriendChatMessages(friendId)
      .then((received) => {
        if (!isCancelled) {
          setMessages(received)
        }
      })
      .catch((error: unknown) => {
        if (!isCancelled) {
          setErrorMessage(toErrorMessage(error))
        }
      })
    // [React] return 함수: 친구가 바뀌거나 화면이 사라질 때 실행된다. 앞 친구의 대화를 지운다
    return () => {
      isCancelled = true
      setMessages(undefined)
      setErrorMessage(undefined)
    }
  }, [friendId])

  return { messages, errorMessage }
}
