import { apiClient, reissueAccessToken } from './client'
import type { CursorResponse } from './cursorResponse'
import type { Sanction } from './report'
import { toSocketUrl } from './socketUrl'

// 익명 전체 채팅 메시지 하나 (백엔드 ChatMessageResponse). 보낸 회원 번호는 응답에 없다
export type ChatMessage = {
  id: number
  // 날마다 바뀌는 익명 이름
  nickname: string
  content: string
  // true면 신고로 가려진 메시지다. content에 원래 내용 대신 안내 문구가 온다
  hidden: boolean
  // 내가 쓴 메시지면 true. 실시간으로 받은 메시지는 내가 쓴 것이어도 false다 (BE #445)
  mine: boolean
  // 한국 시각이고 시간대 표시가 없다 (예: 2026-12-26T09:12:30)
  createdAt: string
}

// GET /api/public/chat/messages (BE #349). 로그인 없이 부를 수 있다.
// 메시지 50개를 오래된 순으로 받는다.
// cursor: 비우면 최신 50개를 받고, 앞 응답의 nextCursor를 그대로 넣으면 그보다 이전 50개를 받는다.
// cursor가 undefined면 axios가 파라미터를 빼고 보낸다
export async function getChatMessages(
  cursor?: string,
): Promise<CursorResponse<ChatMessage>> {
  const response = await apiClient.get<CursorResponse<ChatMessage>>(
    '/api/public/chat/messages',
    { params: { cursor } },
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

// WS /api/public/chat/ws (BE #369). 로그인 없이 연결한다. 받기만 하고 보내기는 sendChatMessage를 쓴다.
// 새 메시지가 저장될 때마다 연결한 모두에게 온다. 내가 보낸 메시지도 온다
// 메시지가 가려지거나 다시 보이게 되면 같은 id의 메시지가 또 온다 (BE #435)
export function openChatSocket(): WebSocket {
  return new WebSocket(toSocketUrl('/api/public/chat/ws'))
}

// 받은 글자를 메시지로 바꾼다. 모양은 조회 API의 메시지와 같다
export function toChatMessage(data: string): ChatMessage {
  return JSON.parse(data) as ChatMessage
}

// 친구와 나눈 1:1 메시지 하나 (백엔드 ChatRoomMessageResponse)
export type FriendChatMessage = {
  id: number
  // 대화방 번호 (BE #427). 같은 상대와 대화방이 여러 개일 수 있어서 이 번호로 어느 대화의 메시지인지 안다
  roomId: number
  // 보낸 회원 번호. 내 회원 번호와 비교해서 내가 보낸 메시지인지 안다
  senderId: number
  // 받은 회원 번호 (BE #410). 실시간으로 받은 메시지가 어느 친구와 나눈 것인지 안다
  receiverId: number
  // 보낸 회원의 지금 닉네임. 탈퇴했으면 null
  nickname: string | null
  content: string
  // true면 신고로 가려진 메시지다. content에 원래 내용 대신 안내 문구가 온다
  hidden: boolean
  // 한국 시각이고 시간대 표시가 없다 (예: 2026-12-26T09:12:30)
  createdAt: string
}

// GET /api/chat/rooms/{roomId}/messages (BE #427). 로그인해야 부를 수 있다.
// 오래된 순으로 50개씩 받는다. cursor는 getChatMessages와 같다. 내가 없는 대화방이면 실패한다
export async function getFriendChatMessages(
  roomId: number,
  cursor?: string,
): Promise<CursorResponse<FriendChatMessage>> {
  const response = await apiClient.get<CursorResponse<FriendChatMessage>>(
    `/api/chat/rooms/${roomId}/messages`,
    { params: { cursor } },
  )
  return response.data
}

// POST /api/chat/friends/{memberId}/messages (BE #393). 로그인해야 부를 수 있다. 저장한 메시지를 돌려받는다.
// 대화방이 없던 친구에게 보내면 대화방이 생긴다. 친구가 아니거나 300자를 넘으면 실패한다
export async function sendFriendChatMessage(
  friendId: number,
  content: string,
): Promise<FriendChatMessage> {
  const response = await apiClient.post<FriendChatMessage>(
    `/api/chat/friends/${friendId}/messages`,
    { content },
  )
  return response.data
}

// 내 1:1 대화방 하나 (백엔드 ChatRoomResponse)
export type ChatRoom = {
  roomId: number
  // 상대의 회원 번호와 지금 닉네임. 탈퇴했으면 nickname이 null이다
  memberId: number
  nickname: string | null
  unreadCount: number
  // 지금 메시지를 보낼 수 있으면 true (BE #427). 친구를 끊었거나, 다시 친구가 되기 전의 대화방이면 false
  active: boolean
  // 그 방의 마지막 메시지 (BE #459)
  lastMessage: FriendChatMessage
}

// GET /api/chat/rooms (BE #419). 최근에 대화한 순서로 온다. 친구를 끊은 상대와 나눈 대화방도 온다
export async function getChatRooms(): Promise<ChatRoom[]> {
  const response = await apiClient.get<ChatRoom[]>('/api/chat/rooms')
  return response.data
}

// PUT /api/chat/rooms/{roomId}/read (BE #427). messageId까지 읽은 것으로 저장한다. 상대에게는 알리지 않는다
export async function readFriendChat(
  roomId: number,
  messageId: number,
): Promise<void> {
  await apiClient.put(`/api/chat/rooms/${roomId}/read`, { messageId })
}

// DELETE /api/chat/rooms/{roomId} (BE #427). 지난 대화가 나에게만 사라진다. 새 메시지가 오면 방이 다시 생긴다
export async function leaveChatRoom(roomId: number): Promise<void> {
  await apiClient.delete(`/api/chat/rooms/${roomId}`)
}

// GET /api/chat/sanctions/me (BE #436). 자유게시판의 제재와 따로 센다. 전체 채팅과 1:1 채팅에 함께 적용된다
export async function getMyChatSanction(): Promise<Sanction> {
  const response = await apiClient.get<Sanction>('/api/chat/sanctions/me')
  return response.data
}

// WS /api/chat/friends/ws?token= (BE #410). 로그인해야 연결할 수 있다. 받기만 하고 보내기는 sendFriendChatMessage를 쓴다.
// 내가 모든 친구와 나누는 새 메시지가 온다. 내가 보낸 메시지도 온다.
// 서버가 15분마다 연결을 닫는다. 토큰이 만료되어 거절됐는지 브라우저가 알 수 없어서 연결할 때마다 토큰을 새로 받는다
export async function openFriendChatSocket(): Promise<WebSocket> {
  const url = toSocketUrl('/api/chat/friends/ws')
  // 브라우저 WebSocket은 Authorization 헤더를 붙일 수 없어서 토큰을 주소에 붙인다
  url.searchParams.set('token', await reissueAccessToken())
  return new WebSocket(url)
}

// 받은 글자를 메시지로 바꾼다. 모양은 조회 API의 메시지와 같다
export function toFriendChatMessage(data: string): FriendChatMessage {
  return JSON.parse(data) as FriendChatMessage
}
