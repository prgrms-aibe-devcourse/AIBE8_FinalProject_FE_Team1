import { useCallback, useEffect, useRef, useState } from 'react'
import {
  getChatRooms,
  openFriendChatSocket,
  readFriendChat,
  type ChatRoom,
} from '../../api/chat'
import { keepSocketConnected } from './keepSocketConnected'

export type ChatRooms = ReturnType<typeof useChatRooms>

// 내 1:1 대화방과 안 읽은 메시지 수 (#318, #328). useWorkbench가 불러서 배지와 ClaudeCodeChat에 쓴다 (#348).
// memberId: 로그인하지 않았으면 undefined. 그동안은 조회도 연결도 하지 않는다
// isChatOpen: Claude Code 탭을 보고 있으면 true. 그동안은 useFriendChatMessages가 연결해서 reloadRooms를 부르므로 여기서는 연결하지 않는다
// 배지는 덧붙이는 표시라서 실패해도 알리지 않는다. 다음에 다시 받을 때 맞춰진다
// - rooms: 최근에 대화한 순서. 아직 받는 중이면 undefined, 한 번도 받지 못했으면 빈 배열
// - reloadRooms: 새 메시지가 왔을 때처럼 목록이 바뀌었을 때 서버에서 다시 받는다
// - readMessages: messageId까지 읽었다고 서버에 알리고 목록을 다시 받는다
export function useChatRooms(
  memberId: number | undefined,
  isChatOpen: boolean,
) {
  // [React] useState: 값이 바뀌면 이 훅을 쓰는 화면이 다시 그려진다
  const [rooms, setRooms] = useState<ChatRoom[]>()
  // [React] useRef: 마지막으로 보낸 조회의 번호. 메시지가 이어서 오면 조회가 겹치므로 늦게 온 앞 응답을 버린다
  const lastRequestRef = useRef(0)

  // [React] useCallback + []: 함수를 한 번만 만든다. 쓰는 쪽의 useEffect가 그릴 때마다 다시 실행되지 않게 한다
  const reloadRooms = useCallback(async () => {
    const request = ++lastRequestRef.current
    const received = await getChatRooms().catch(() => undefined)
    if (request === lastRequestRef.current) {
      setRooms((current) => received ?? current ?? [])
    }
  }, [])

  const readMessages = useCallback(
    async (roomId: number, messageId: number) => {
      await readFriendChat(roomId, messageId).catch(() => undefined)
      await reloadRooms()
    },
    [reloadRooms],
  )

  // [React] useEffect + [memberId]: 화면이 나타난 뒤, 그리고 로그인한 회원이 바뀔 때마다 실행되어 목록을 받는다
  useEffect(() => {
    if (memberId === undefined) {
      return
    }
    void reloadRooms()
    // [React] return 함수: 회원이 바뀌거나 화면이 사라질 때 실행된다. 앞 회원의 목록을 지우고 늦게 온 응답도 버린다
    return () => {
      lastRequestRef.current += 1
      setRooms(undefined)
    }
  }, [memberId, reloadRooms])

  // [React] useEffect + [memberId, isChatOpen]: Claude Code 탭을 보고 있지 않으면 연결하고 보면 끊는다
  useEffect(() => {
    if (memberId === undefined || isChatOpen) {
      return
    }
    const { disconnect } = keepSocketConnected({
      openSocket: openFriendChatSocket,
      onConnected: reloadRooms,
      onMessage: () => void reloadRooms(),
    })
    return disconnect
  }, [memberId, isChatOpen, reloadRooms])

  return { rooms, reloadRooms, readMessages }
}
