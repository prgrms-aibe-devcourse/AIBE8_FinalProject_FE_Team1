import { apiClient } from './client'

// 친구 서버 요청 (BE #323). 모두 로그인해야 한다 (비로그인이면 401)

// 내 친구 한 명 (백엔드 FriendResponse). memberId는 친구를 지우거나 차단할 때 쓴다
export type Friend = {
  memberId: number
  nickname: string
}

// 친구로 추가하기 전에 보여 주는 코드 주인 (백엔드 FriendProfileResponse)
export type FriendProfile = {
  nickname: string
}

// GET /api/friends. 최근에 친구가 된 순서로 온다. 탈퇴한 회원은 빠진다
export async function getFriends(): Promise<Friend[]> {
  const response = await apiClient.get<Friend[]>('/api/friends')
  return response.data
}

// GET /api/friends/codes/{friendCode}. 코드 주인의 닉네임을 확인한다.
// 없는 코드(탈퇴·차단 포함)면 404, 내 코드면 400, 이미 친구면 409
export async function getFriendProfile(
  friendCode: string,
): Promise<FriendProfile> {
  const response = await apiClient.get<FriendProfile>(
    `/api/friends/codes/${encodeURIComponent(friendCode)}`,
  )
  return response.data
}

// POST /api/friends. 수락 없이 바로 친구가 된다. 실패하는 경우는 getFriendProfile과 같다
export async function createFriend(friendCode: string): Promise<void> {
  await apiClient.post('/api/friends', { friendCode })
}

// DELETE /api/friends/{memberId}. 상대의 친구 목록에서도 사라진다
export async function deleteFriend(memberId: number): Promise<void> {
  await apiClient.delete(`/api/friends/${memberId}`)
}
