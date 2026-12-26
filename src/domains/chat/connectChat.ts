import {
  getChatMessages,
  openChatSocket,
  toChatMessage,
  type ChatMessage,
} from '../../api/chat'
import type { CursorResponse } from '../../api/cursorResponse'
import { isConnectionLost } from './connectionLost'

const FIRST_RETRY_DELAY_MS = 1000
const MAX_RETRY_DELAY_MS = 30_000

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

type ChatConnection = {
  // 받기를 멈춘다
  disconnect: () => void
  // 다음 차례를 기다리지 않고 바로 다시 연결한다. 이미 연결하는 중이면 아무것도 안 한다
  reconnect: () => void
}

// 익명 전체 채팅을 받기 시작한다 (#262).
// 연결이 끊기면 1초, 2초, 4초…로 간격을 늘리며(최대 30초) 다시 연결한다
export function connectChat(listener: ChatListener): ChatConnection {
  let isStopped = false
  let failedCount = 0
  let retryTimer: number | undefined
  let socket: WebSocket

  const loadLatest = async () => {
    const page = await getChatMessages()
    if (!isStopped) {
      listener.onLatest(page)
    }
  }

  const connect = () => {
    const opened = openChatSocket()
    socket = opened
    opened.onopen = () => {
      // 서버는 연결되기 전의 메시지를 다시 보내지 않으므로 연결된 뒤에 조회해서 채운다.
      // 조회에 실패하면 빈 곳이 남으므로 연결을 닫고 처음부터 다시 연결한다
      loadLatest().then(
        () => {
          failedCount = 0
          listener.onConnectionLostChange?.(false)
        },
        () => opened.close(),
      )
    }
    opened.onmessage = (event: MessageEvent<string>) => {
      if (!isStopped) {
        listener.onMessage(toChatMessage(event.data))
      }
    }
    // 연결하지 못했을 때도 불린다
    opened.onclose = () => {
      if (isStopped) {
        return
      }
      const delay = Math.min(
        FIRST_RETRY_DELAY_MS * 2 ** failedCount,
        MAX_RETRY_DELAY_MS,
      )
      failedCount += 1
      if (isConnectionLost(failedCount)) {
        listener.onConnectionLostChange?.(true)
      }
      retryTimer = window.setTimeout(connect, delay)
    }
  }

  // 실시간 연결이 안 되는 곳에서도 메시지를 볼 수 있게 연결을 기다리지 않고 한 번 조회한다
  loadLatest().catch((error: unknown) => {
    if (!isStopped) {
      listener.onLoadError(error)
    }
  })
  connect()

  return {
    disconnect: () => {
      isStopped = true
      window.clearTimeout(retryTimer)
      socket.close()
    },
    reconnect: () => {
      if (socket.readyState === WebSocket.CLOSED) {
        // 기다리던 다음 차례를 지우지 않으면 연결이 두 개가 된다
        window.clearTimeout(retryTimer)
        connect()
      }
    },
  }
}
