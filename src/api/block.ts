import { apiClient } from './client'

// 회원 차단 서버 요청 (BE #322). 모두 로그인해야 한다 (비로그인이면 401)

// 내가 차단한 회원 한 명 (백엔드 BlockedMemberResponse). memberId는 차단을 풀 때 쓴다
export type BlockedMember = {
  memberId: number
  nickname: string
}

// GET /api/blocks. 최근에 차단한 순서로 온다. 나를 차단한 회원은 나오지 않는다
export async function getBlockedMembers(): Promise<BlockedMember[]> {
  const response = await apiClient.get<BlockedMember[]>('/api/blocks')
  return response.data
}

// POST /api/blocks. 친구였다면 서버가 친구도 끊는다
export async function createBlock(memberId: number): Promise<void> {
  await apiClient.post('/api/blocks', { memberId })
}

// DELETE /api/blocks/{memberId}. 차단을 풀어도 끊긴 친구는 돌아오지 않는다
export async function deleteBlock(memberId: number): Promise<void> {
  await apiClient.delete(`/api/blocks/${memberId}`)
}
