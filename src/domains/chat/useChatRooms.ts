import { useCallback, useEffect, useRef, useState } from 'react'
import { getChatRooms, readFriendChat, type ChatRoom } from '../../api/chat'

// 내 1:1 대화방과 안 읽은 메시지 수 (#318). Claude Code 탭(ClaudeCodeChat)이 쓴다.
// 배지는 덧붙이는 표시라서 실패해도 알리지 않는다. 다음에 다시 받을 때 맞춰진다
// - rooms: 최근에 대화한 순서. 아직 받는 중이면 undefined, 한 번도 받지 못했으면 빈 배열
// - reloadRooms: 새 메시지가 왔을 때처럼 목록이 바뀌었을 때 서버에서 다시 받는다
// - readMessages: messageId까지 읽었다고 서버에 알리고 목록을 다시 받는다
export function useChatRooms() {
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
    async (friendId: number, messageId: number) => {
      await readFriendChat(friendId, messageId).catch(() => undefined)
      await reloadRooms()
    },
    [reloadRooms],
  )

  // [React] useEffect: 화면이 나타난 뒤 한 번 실행되어 목록을 받는다
  useEffect(() => {
    void reloadRooms()
  }, [reloadRooms])

  return { rooms, reloadRooms, readMessages }
}
