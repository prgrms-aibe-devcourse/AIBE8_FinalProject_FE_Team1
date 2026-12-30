import { useCallback, useEffect, useRef, useState } from 'react'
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
  addOlderMessages,
  applyLatestMessages,
  isWithFriend,
  type ChatHistory,
} from './chatMessageList'
import { keepSocketConnected } from './keepSocketConnected'

const EMPTY_HISTORY: ChatHistory<FriendChatMessage> = {
  messages: [],
  olderCursor: undefined,
}

// 친구 한 명과 나눈 1:1 메시지 (#293, #297, #315, #317). Claude Code 탭(ClaudeCodeChat)이 쓴다.
// 로그인한 회원이 바뀌면 연결도 새로 열어야 하므로, 쓰는 쪽이 회원마다 새로 그려야 한다 (ClaudeCodeChat의 key).
// friendId가 undefined면 고른 친구가 없는 것이라 보여 줄 메시지가 없다
// onRoomsChange: 다른 대화에 메시지가 오가거나 연결이 다시 되어 대화방 목록이 바뀌었을 수 있을 때 부른다 (#318).
// 이 함수가 바뀌면 다시 연결하므로 useCallback으로 만든 함수를 넘겨야 한다
// - messages: 오래된 순서. 새 메시지도 실시간으로 들어온다. 아직 받는 중이거나 받지 못했으면 undefined, 나눈 대화가 없으면 빈 배열
// - errorMessage: 받지 못했을 때 보여 줄 문장
// - hasOlder: 아직 받지 않은 이전 메시지가 있으면 true
// - olderErrorMessage: 이전 메시지를 받지 못했을 때 보여 줄 문장
// - loadOlderMessages: 이전 메시지 50개를 목록 앞에 붙인다. 더 없거나 받는 중이면 아무것도 안 한다
// - sendMessage: 메시지를 보내고, 그 친구와 나눈 대화를 보고 있으면 목록에 넣는다. 실패하면 에러를 던진다
export function useFriendChatMessages(
  friendId: number | undefined,
  onRoomsChange: () => void,
) {
  // [React] useState: 값이 바뀌면 이 훅을 쓰는 화면이 다시 그려진다
  const [history, setHistory] = useState<ChatHistory<FriendChatMessage>>()
  const [errorMessage, setErrorMessage] = useState<string>()
  const [olderErrorMessage, setOlderErrorMessage] = useState<string>()
  // [React] useRef: 지금 고른 친구. 응답이나 실시간 메시지가 왔을 때 그 사이에 바뀐 값을 읽어야 해서 ref에 둔다
  const openFriendIdRef = useRef<number>(undefined)
  // 지금 이전 메시지를 받고 있는 위치. 스크롤하는 동안 같은 요청을 두 번 보내지 않게 막는다.
  // 친구를 바꾸면 위치도 달라서 앞 친구의 요청을 기다리지 않는다
  const loadingCursorRef = useRef<string>(undefined)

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
          setHistory((current = EMPTY_HISTORY) =>
            applyLatestMessages(current, received),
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
      setHistory(undefined)
      setErrorMessage(undefined)
      setOlderErrorMessage(undefined)
    }
  }, [friendId])

  // [React] useCallback + []: 함수를 한 번만 만든다. 아래 useEffect가 쓰므로 그릴 때마다 바뀌면 다시 연결된다
  const addMessage = useCallback((message: FriendChatMessage) => {
    setHistory((current = EMPTY_HISTORY) => ({
      ...current,
      messages: addChatMessage(current.messages, message),
    }))
  }, [])

  // [React] useEffect + []: 화면이 나타난 뒤 한 번 실행된다. 친구를 바꿔도 다시 연결하지 않는다.
  // disconnect를 return해서 로그아웃하거나 다른 탭으로 가서 화면이 사라질 때 연결을 끊는다
  useEffect(() => {
    const { disconnect } = keepSocketConnected({
      openSocket: openFriendChatSocket,
      onConnected: async () => {
        onRoomsChange()
        const openFriendId = openFriendIdRef.current
        if (openFriendId === undefined) {
          return
        }
        const latest = await getFriendChatMessages(openFriendId)
        // 기다리는 사이에 친구를 바꿨으면 버린다. 바꾼 친구의 메시지는 위의 useEffect가 받는다
        if (openFriendIdRef.current === openFriendId) {
          setErrorMessage(undefined)
          setHistory((current = EMPTY_HISTORY) =>
            applyLatestMessages(current, latest),
          )
        }
      },
      onMessage: (data) => {
        const message = toFriendChatMessage(data)
        const openFriendId = openFriendIdRef.current
        if (openFriendId !== undefined && isWithFriend(message, openFriendId)) {
          addMessage(message)
        }
        // 보고 있는 친구가 보낸 메시지는 화면이 읽음 처리를 하면서 목록을 다시 받는다
        if (message.senderId !== openFriendId) {
          onRoomsChange()
        }
      },
    })
    return disconnect
  }, [addMessage, onRoomsChange])

  const sendMessage = async (receiverId: number, content: string) => {
    const sent = await sendFriendChatMessage(receiverId, content)
    // 응답을 기다리는 사이에 다른 친구로 바꿨으면 넣지 않는다. 그 친구를 다시 고르면 서버에서 받는다
    if (openFriendIdRef.current === receiverId) {
      addMessage(sent)
    }
  }

  // [React] useCallback + [friendId, cursor]: 둘 중 하나가 바뀔 때만 함수를 새로 만든다.
  // 화면의 useEffect가 이 함수가 바뀌면 다시 실행되므로, 실패 문구를 그릴 때는 바뀌지 않아야 요청이 되풀이되지 않는다
  const cursor = history?.olderCursor
  const loadOlderMessages = useCallback(async () => {
    if (
      friendId === undefined ||
      cursor === undefined ||
      loadingCursorRef.current === cursor
    ) {
      return
    }
    loadingCursorRef.current = cursor
    setOlderErrorMessage(undefined)
    try {
      const older = await getFriendChatMessages(friendId, cursor)
      // 기다리는 사이에 친구를 바꿨으면 버린다
      if (openFriendIdRef.current === friendId) {
        setHistory(
          (current) => current && addOlderMessages(current, cursor, older),
        )
      }
    } catch (error) {
      if (openFriendIdRef.current === friendId) {
        setOlderErrorMessage(toErrorMessage(error))
      }
    } finally {
      if (loadingCursorRef.current === cursor) {
        loadingCursorRef.current = undefined
      }
    }
  }, [friendId, cursor])

  return {
    // 조회에 실패한 뒤 실시간으로 온 메시지만 보여 주면 그것이 대화 전부로 보이므로, 다시 조회할 때까지 감춘다
    messages: errorMessage === undefined ? history?.messages : undefined,
    errorMessage,
    hasOlder: cursor !== undefined,
    olderErrorMessage,
    loadOlderMessages,
    sendMessage,
  }
}
