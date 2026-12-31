import {
  getChatMessages,
  getMyChatNickname,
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

// 메시지 목록을 받는다 (#344). cursor를 비우면 최신 50개다.
// 목록 API는 Access Token이 만료돼도 실패하지 않고 내 메시지의 mine까지 false로 준다.
// 그래서 로그인했으면 로그인이 필요한 API를 먼저 불러 만료된 토큰을 새로 받게 한다. 실패해도 메시지는 보여 준다
export async function loadChatMessages(
  isSignedIn: boolean,
  cursor?: string,
): Promise<CursorResponse<ChatMessage>> {
  if (isSignedIn) {
    await getMyChatNickname().catch(() => undefined)
  }
  return getChatMessages(cursor)
}

// 익명 전체 채팅을 받기 시작한다 (#262). 끊기면 다시 연결하고 최신 메시지를 조회해서 채운다
export function connectChat(
  listener: ChatListener,
  isSignedIn = false,
): SocketConnection {
  let isStopped = false

  const loadLatest = async () => {
    const page = await loadChatMessages(isSignedIn)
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
