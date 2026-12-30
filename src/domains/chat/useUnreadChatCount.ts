import { useEffect, useState } from 'react'
import { addUnreadMessages, type UnreadMessages } from './chatMessageList'
import { connectChat } from './connectChat'

// Codex 탭을 보고 있지 않을 때 온 익명 전체 채팅 메시지 개수 (#266). Workbench가 배지에 쓴다.
// isChatOpen: Codex 탭을 보고 있으면 true. 그동안은 CodexChat이 메시지를 받으므로 여기서는 연결하지 않고 0을 돌려준다
export function useUnreadChatCount(isChatOpen: boolean): number {
  // [React] useState: 바뀌면 배지가 다시 그려진다. 아직 어디까지 봤는지 정하지 못했으면 undefined
  const [unread, setUnread] = useState<UnreadMessages>()

  // [React] useEffect + [isChatOpen]: 처음 그려진 뒤, 그리고 Codex 탭을 열거나 닫을 때마다 실행된다
  useEffect(() => {
    if (isChatOpen) {
      return
    }
    const { disconnect } = connectChat({
      // 처음 받은 최신 메시지까지는 본 것으로 여기고, 그 뒤에 온 것만 센다
      onLatest: (latest) =>
        setUnread((current) =>
          current === undefined
            ? { seenId: latest.items.at(-1)?.id ?? 0, messages: [] }
            : addUnreadMessages(current, latest.items),
        ),
      onMessage: (message) =>
        setUnread((current) => {
          // 처음 조회보다 먼저 온 메시지면 그 앞까지 본 것으로 여긴다. 가려진 메시지는 새 메시지가 아니라서 조회를 기다린다
          if (current === undefined && message.hidden) {
            return undefined
          }
          return addUnreadMessages(
            current ?? { seenId: message.id - 1, messages: [] },
            [message],
          )
        }),
      // 배지는 덧붙이는 표시라서 실패해도 알리지 않는다. connectChat이 다시 연결하면서 또 조회한다
      onLoadError: () => undefined,
    })
    // [React] return 함수: Codex 탭을 열거나 화면이 사라질 때 실행된다. 연결을 끊고 배지를 지운다
    return () => {
      disconnect()
      setUnread(undefined)
    }
  }, [isChatOpen])

  return unread?.messages.length ?? 0
}
