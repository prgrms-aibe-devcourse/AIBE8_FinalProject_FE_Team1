import { useEffect, useRef, useState } from 'react'
import {
  getFriendChatMessages,
  openFriendChatSocket,
  sendFriendChatMessage,
  toFriendChatMessage,
  type FriendChatMessage,
} from '../../api/chat'
import { toErrorMessage } from '../../api/client'
import {
  addChatMessage,
  isWithFriend,
  mergeLatestMessages,
} from './chatMessageList'
import { keepSocketConnected } from './keepSocketConnected'

// 친구 한 명과 나눈 최신 1:1 메시지 50개 과 그 뒤에 온 새 메시지 (#293, #297, #315). Claude Code 탭(ClaudeCodeChat)이 쓴다.
// 로그인한 회원이 바뀌면 연결도 새로 열어야 하므로, 쓰는 쪽이 회원마다 새로 그려야 한다 (ClaudeCodeChat의 key).
// friendId가 undefined면 고른 친구가 없는 것이라 보여 줄 메시지가 없다
// - messages: 오래된 순서. 새 메시지도 실시간으로 들어온다. 아직 받는 중이거나 받지 못했으면 undefined, 나눈 대화가 없으면 빈 배열
// - errorMessage: 받지 못했을 때 보여 줄 문장
// - sendMessage: 메시지를 보내고, 그 친구와 나눈 대화를 보고 있으면 목록에 넣는다. 실패하면 에러를 던진다
export function useFriendChatMessages(friendId: number | undefined) {
  // [React] useState: 값이 바뀌면 이 훅을 쓰는 화면이 다시 그려진다
  const [messages, setMessages] = useState<FriendChatMessage[]>()
  const [errorMessage, setErrorMessage] = useState<string>()
  // [React] useRef: 지금 고른 친구. 응답이나 실시간 메시지가 왔을 때 그 사이에 바뀐 값을 읽어야 해서 ref에 둔다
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
          // 받는 사이에 보내거나 실시간으로 받은 메시지는 received에 없을 수 있어서 이미 있는 목록(current)에 더한다
          setMessages((current = []) => mergeLatestMessages(current, received))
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

  // [React] useEffect + []: 화면이 나타난 뒤 한 번 실행된다. 친구를 바꿔도 다시 연결하지 않는다.
  // disconnect를 return해서 로그아웃하거나 다른 탭으로 가서 화면이 사라질 때 연결을 끊는다
  useEffect(() => {
    const { disconnect } = keepSocketConnected({
      openSocket: openFriendChatSocket,
      onConnected: async () => {
        const openFriendId = openFriendIdRef.current
        if (openFriendId === undefined) {
          return
        }
        const latest = await getFriendChatMessages(openFriendId)
        // 기다리는 사이에 친구를 바꿨으면 버린다. 바꾼 친구의 메시지는 위의 useEffect가 받는다
        if (openFriendIdRef.current === openFriendId) {
          setErrorMessage(undefined)
          setMessages((current = []) => mergeLatestMessages(current, latest))
        }
      },
      onMessage: (data) => {
        const message = toFriendChatMessage(data)
        const openFriendId = openFriendIdRef.current
        if (openFriendId !== undefined && isWithFriend(message, openFriendId)) {
          setMessages((current = []) => addChatMessage(current, message))
        }
      },
    })
    return disconnect
  }, [])

  const sendMessage = async (receiverId: number, content: string) => {
    const sent = await sendFriendChatMessage(receiverId, content)
    // 응답을 기다리는 사이에 다른 친구로 바꿨으면 넣지 않는다. 그 친구를 다시 고르면 서버에서 받는다
    if (openFriendIdRef.current === receiverId) {
      setMessages((current = []) => addChatMessage(current, sent))
    }
  }

  return {
    // 조회에 실패한 뒤 실시간으로 온 메시지만 보여 주면 그것이 대화 전부로 보이므로, 다시 조회할 때까지 감춘다
    messages: errorMessage === undefined ? messages : undefined,
    errorMessage,
    sendMessage,
  }
}
