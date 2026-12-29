import {
  getChatMessages,
  openChatSocket,
  toChatMessage,
  type ChatMessage,
} from '../../api/chat'
import type { CursorResponse } from '../../api/cursorResponse'
import { isConnectionLost } from './connectionLost'
import {
  keepSocketConnected,
  type SocketConnection,
} from './keepSocketConnected'

type ChatListener = {
  // 조회 API로 최신 메시지를 받았을 때. 처음 열 때와 연결될 때마다 부른다
  onLatest: (page: CursorResponse<ChatMessage>) => void
  // 새 메시지 하나를 실시간으로 받았을 때
  onMessage: (message: ChatMessage) => void
  // 처음 조회가 실패했을 때
  onLoadError: (error: unknown) => void
  // 다시 연결하기에 여러 번 실패하면 true, 다시 연결되면 false를 넘긴다. 연결 상태를 보여 주지 않는 곳은 비운다
  onConnectionLostChange?: (isLost: boolean) => void
}

// 익명 전체 채팅을 받기 시작한다 (#262). 끊기면 다시 연결하고 최신 메시지를 조회해서 채운다
export function connectChat(listener: ChatListener): SocketConnection {
  let isStopped = false

  const loadLatest = async () => {
    const page = await getChatMessages()
    if (!isStopped) {
      listener.onLatest(page)
    }
  }

  // 실시간 연결이 안 되는 곳에서도 메시지를 볼 수 있게 연결을 기다리지 않고 한 번 조회한다
  loadLatest().catch((error: unknown) => {
    if (!isStopped) {
      listener.onLoadError(error)
    }
  })
  const { disconnect, reconnect } = keepSocketConnected({
    openSocket: async () => openChatSocket(),
    onConnected: loadLatest,
    onMessage: (data) => listener.onMessage(toChatMessage(data)),
    onFailedCountChange: (failedCount) =>
      listener.onConnectionLostChange?.(isConnectionLost(failedCount)),
  })

  return {
    disconnect: () => {
      isStopped = true
      disconnect()
    },
    reconnect,
  }
}
