import { apiClient } from './client'

// 채용공고 API. 직무 파일 › 지역 구역 (BE #391). 로그인 없이 부를 수 있다

// 직무. 직무마다 파일 하나 (BE JobCategory)
export type JobCategory =
  | 'BACKEND'
  | 'FRONTEND'
  | 'MOBILE'
  | 'DATA_AI'
  | 'INFRA_SECURITY'
  | 'PRODUCT'
  | 'DESIGN'
  | 'MARKETING'
  | 'SALES'
  | 'MANAGEMENT'

// 공고 하나 (BE JobPostingResponse). 상세 화면이 없어서 회사 이름을 누르면 link(회사 채용 페이지 원문)를 새 탭으로 연다 (POL-JOB-11)
export type JobPosting = {
  id: number
  company: string
  title: string
  // 마감일 (예: 2027-01-15). null이면 상시채용
  deadline: string | null
  link: string
  // 기술스택 (예: Spring, Java). 개발이 아닌 직무이거나 본문에서 찾지 못했으면 빈 배열
  stacks: string[]
}

// 지역 구역 하나 (BE JobRegionResponse). region은 지역 이름(예: 서울, 원격). 공고가 없는 지역은 오지 않는다
export type JobRegionSection = {
  region: string
  postings: JobPosting[]
}

// 채용공고 파일 하나 (BE JobPostingFileResponse). 공고는 마감일이 가까운 순이고, 상시채용은 맨 뒤에 있다
export type JobPostingFile = {
  category: JobCategory
  regions: JobRegionSection[]
}

// GET /api/public/job-postings?category=BACKEND
export async function getJobPostingFile(
  category: JobCategory,
): Promise<JobPostingFile> {
  const { data } = await apiClient.get<JobPostingFile>(
    '/api/public/job-postings',
    { params: { category } },
  )
  return data
}

// GET /api/public/job-postings/stacks. 필터 창에 보여 줄 기술스택 목록
export async function getJobStacks(): Promise<string[]> {
  const { data } = await apiClient.get<string[]>(
    '/api/public/job-postings/stacks',
  )
  return data
}
