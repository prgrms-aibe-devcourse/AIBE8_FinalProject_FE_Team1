import { useEffect, useRef, useState } from 'react'
import {
  getFriendChatMessages,
  sendFriendChatMessage,
  type FriendChatMessage,
} from '../../api/chat'
import { toErrorMessage } from '../../api/client'
import { addChatMessage } from './chatMessageList'

// 친구 한 명과 나눈 최신 1:1 메시지 50개 (#293, #297). Claude Code 탭(ClaudeCodeChat)이 쓴다.
// friendId가 undefined면 고른 친구가 없는 것이라 메시지를 받지 않는다
// - messages: 오래된 순서. 아직 받는 중이면 undefined, 나눈 대화가 없으면 빈 배열
// - errorMessage: 받지 못했을 때 보여 줄 문장
// - sendMessage: 메시지를 보내고, 그 친구와 나눈 대화를 보고 있으면 목록에 넣는다. 실패하면 에러를 던진다
export function useFriendChatMessages(friendId: number | undefined) {
  // [React] useState: 값이 바뀌면 이 훅을 쓰는 화면이 다시 그려진다
  const [messages, setMessages] = useState<FriendChatMessage[]>()
  const [errorMessage, setErrorMessage] = useState<string>()
  // [React] useRef: 지금 고른 친구. 보내기 응답이 왔을 때 기다리는 사이에 바뀐 값을 읽어야 해서 ref에 둔다
  const openFriendIdRef = useRef<number>(undefined)

  // [React] useEffect + [friendId]: 화면이 나타난 뒤, 그리고 친구가 바뀔 때마다 실행된다
  useEffect(() => {
    openFriendIdRef.current = friendId
    if (friendId === undefined) {
      return
    }
    // 응답을 기다리는 사이에 친구가 바뀌었으면 앞 친구의 결과를 버린다
    let isCancelled = false
    getFriendChatMessages(friendId)
      .then((received) => {
        if (!isCancelled) {
          // 받는 사이에 보내기가 끝난 메시지는 received에 없을 수 있어서 이미 있는 목록(current)에 더한다
          setMessages((current = []) =>
            received.reduce(addChatMessage, current),
          )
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

  const sendMessage = async (receiverId: number, content: string) => {
    const sent = await sendFriendChatMessage(receiverId, content)
    // 응답을 기다리는 사이에 다른 친구로 바꿨으면 넣지 않는다. 그 친구를 다시 고르면 서버에서 받는다
    if (openFriendIdRef.current === receiverId) {
      setMessages((current = []) => addChatMessage(current, sent))
    }
  }

  return { messages, errorMessage, sendMessage }
}
