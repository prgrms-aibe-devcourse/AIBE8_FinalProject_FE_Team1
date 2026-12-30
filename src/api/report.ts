import type { FriendChatMessage } from './chat'
import { apiClient } from './client'
import type { PostAuthor, PostImage } from './community'
import type { CursorResponse } from './cursorResponse'

// 신고·제재 API (BE #423). 전체 채팅과 1:1 채팅 메시지도 신고한다 (BE #435, #437). 모두 로그인해야 하고, 신고 목록과 처리는 관리자만 부를 수 있다 (아니면 403)

// CHAT_MESSAGE는 전체 채팅 메시지, CHAT_ROOM_MESSAGE는 1:1 채팅 메시지다
export type ReportTargetType =
  'POST' | 'COMMENT' | 'CHAT_MESSAGE' | 'CHAT_ROOM_MESSAGE'

export type ReportReason =
  'ABUSE' | 'OBSCENE' | 'POLITICAL' | 'SPAM' | 'PRIVACY' | 'COPYRIGHT' | 'ETC'

export type SanctionType = 'WARNING' | 'THREE_DAYS' | 'SEVEN_DAYS'

// 신고할 글이나 댓글이나 채팅 메시지
export type ReportTarget = {
  targetType: ReportTargetType
  targetId: number
}

// 같은 글이나 댓글에 들어온 신고를 하나로 묶은 것 (BE ReportResponse)
export type Report = ReportTarget & {
  reportId: number
  author: PostAuthor
  // 신고한 순간의 제목과 내용. 댓글이면 title이 null이다
  title: string | null
  content: string
  images: PostImage[]
  reasons: ReportReason[]
  reportCount: number
  // 승인하면 작성자가 받을 제재. 채팅 메시지는 채팅 제재를 따로 세어서 null이다
  nextSanction: SanctionType | null
  createdAt: string
}

// 내 제재 상태 (BE SanctionResponse). 받은 적이 없으면 count가 0이고 나머지는 null이다
export type Sanction = {
  count: number
  type: SanctionType | null
  // 글쓰기가 정지된 동안만 값이 있다. 한국 시각이고 시간대 표시가 없다
  suspendedUntil: string | null
}

// POST /api/reports. 이미 신고했으면 409
export async function createReport(
  target: ReportTarget,
  reason: ReportReason,
): Promise<void> {
  await apiClient.post('/api/reports', { ...target, reason })
}

// GET /api/sanctions/me
export async function getMySanction(): Promise<Sanction> {
  const response = await apiClient.get<Sanction>('/api/sanctions/me')
  return response.data
}

// GET /api/admin/reports. 관리자가 아직 처리하지 않은 신고만 준다
export async function getPendingReports(
  cursor?: string,
): Promise<CursorResponse<Report>> {
  const response = await apiClient.get<CursorResponse<Report>>(
    '/api/admin/reports',
    { params: { cursor } },
  )
  return response.data
}

// GET /api/admin/reports/{reportId}/messages (BE #437). 신고된 1:1 메시지와 앞뒤 10개씩을 오래된 것부터 준다.
// 이미 처리한 신고면 409
export async function getReportedMessages(
  reportId: number,
): Promise<FriendChatMessage[]> {
  const response = await apiClient.get<FriendChatMessage[]>(
    `/api/admin/reports/${reportId}/messages`,
  )
  return response.data
}

// PATCH /api/admin/reports/{reportId}. 다른 관리자가 먼저 처리했으면 409
export async function handleReport(
  reportId: number,
  accepted: boolean,
): Promise<void> {
  await apiClient.patch(`/api/admin/reports/${reportId}`, { accepted })
}
