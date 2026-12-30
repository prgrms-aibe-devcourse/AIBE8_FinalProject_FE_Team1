import { apiClient } from './client'

// 월급 현황에 쓰는 내 연봉과 근무 시간 서버 요청 (BE #454). 모두 로그인해야 한다 (비로그인이면 401)

// 연봉은 세후 금액이고 원 단위다. 시각은 '09:00' 모양이다
export type SalarySetting = {
  annualSalary: number
  workStartTime: string
  workEndTime: string
}

// GET /api/members/me/salary. 저장한 값이 없으면 204라서 undefined를 돌려준다
export async function getMySalary(): Promise<SalarySetting | undefined> {
  const response = await apiClient.get<SalarySetting>('/api/members/me/salary')
  return response.status === 204 ? undefined : response.data
}

// PUT /api/members/me/salary. 이미 저장했으면 새 값으로 바뀐다
export async function saveMySalary(setting: SalarySetting): Promise<void> {
  await apiClient.put('/api/members/me/salary', setting)
}

// DELETE /api/members/me/salary
export async function deleteMySalary(): Promise<void> {
  await apiClient.delete('/api/members/me/salary')
}
