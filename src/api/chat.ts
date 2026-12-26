import { apiClient } from './client'
import type { CursorResponse } from './cursorResponse'

// 익명 전체 채팅 메시지 하나 (백엔드 ChatMessageResponse). 보낸 회원 번호는 응답에 없다
export type ChatMessage = {
  id: number
  // 날마다 바뀌는 익명 이름
  nickname: string
  content: string
  // 한국 시각이고 시간대 표시가 없다 (예: 2026-12-26T09:12:30)
  createdAt: string
}

// GET /api/public/chat/messages (BE #349). 로그인 없이 부를 수 있다.
// 최신 메시지 50개를 오래된 순으로 받는다
export async function getChatMessages(): Promise<CursorResponse<ChatMessage>> {
  const response = await apiClient.get<CursorResponse<ChatMessage>>(
    '/api/public/chat/messages',
  )
  return response.data
}

// POST /api/chat/messages (BE #349). 로그인해야 부를 수 있다. 저장한 메시지를 돌려받는다.
// 300자를 넘거나 5초 안에 6번째로 보내면 실패한다
export async function sendChatMessage(content: string): Promise<ChatMessage> {
  const response = await apiClient.post<ChatMessage>('/api/chat/messages', {
    content,
  })
  return response.data
}

// GET /api/chat/nicknames/me (BE #386). 로그인해야 부를 수 있다.
// 내가 오늘 쓸 익명 이름을 받는다. 아직 메시지를 보내지 않았어도 이름이 있다
export async function getMyChatNickname(): Promise<string> {
  const response = await apiClient.get<{ nickname: string }>(
    '/api/chat/nicknames/me',
  )
  return response.data.nickname
}
