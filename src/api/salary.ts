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

// 하루 근무 기록 (BE #457). 날짜는 '2026-12-31', 시각은 '09:00' 모양이다.
// 야근은 저장하지 않고 화면이 계산한다. 아직 일하는 중이면 endTime이 null이다.
// 무급휴가(BE #461)면 unpaidLeave가 true이고 시각이 모두 null이다
export type WorkRecord = {
  workDate: string
  startTime: string | null
  endTime: string | null
  unpaidLeave?: boolean
}

// GET /api/members/me/work-records. month는 '2026-12' 모양이다. 날짜순으로 온다
export async function getMyWorkRecords(month: string): Promise<WorkRecord[]> {
  const response = await apiClient.get<WorkRecord[]>(
    '/api/members/me/work-records',
    { params: { month } },
  )
  return response.data
}

// PUT /api/members/me/work-records/{workDate}. 이미 있으면 새 값으로 바뀐다. 앞으로 올 날짜는 400
export async function saveMyWorkRecord({
  workDate,
  startTime,
  endTime,
  unpaidLeave = false,
}: WorkRecord): Promise<void> {
  await apiClient.put(`/api/members/me/work-records/${workDate}`, {
    startTime,
    endTime,
    unpaidLeave,
  })
}

// DELETE /api/members/me/work-records/{workDate}
export async function deleteMyWorkRecord(workDate: string): Promise<void> {
  await apiClient.delete(`/api/members/me/work-records/${workDate}`)
}
