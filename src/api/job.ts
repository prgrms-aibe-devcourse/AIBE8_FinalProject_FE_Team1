import {
  getSampleJobPostingFile,
  getSampleJobStacks,
} from '../domains/job/sampleJobPostings'

// 채용공고 API (BE #134). 직군 폴더 › 경력 파일 › 지역 구역 (서비스 정책 POL-JOB-09)

// 직군. 직군마다 폴더 하나 (BE JobCategory)
export type JobCategory = 'BACKEND' | 'FRONTEND' | 'CLOUD' | 'DEVOPS'

// 경력. 경력마다 파일 하나 (BE JobCareer). 경력 무관 공고는 두 파일 모두에 보인다
export type JobCareer = 'NEW' | 'EXPERIENCED'

// 공고 하나 (BE JobPostingResponse). 상세 화면이 없어서 회사 이름을 누르면 link(사람인 원문)를 새 탭으로 연다 (POL-JOB-11)
export type JobPosting = {
  id: number
  company: string
  title: string
  // 마감일 (예: 2027-01-15). null이면 상시채용
  deadline: string | null
  link: string
  // 기술스택 (예: Spring, Java). 아직 백엔드 응답에 없어서 샘플에만 있다. 백엔드에 추가하면 같은 이름으로 받는다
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
  career: JobCareer
  regions: JobRegionSection[]
}

// 백엔드에 연결할 때 아래 함수 안만 apiClient 호출로 바꾼다.
// 지금은 기술스택이 백엔드에 없어서, 화면을 먼저 만들려고 샘플 데이터가 답한다

// GET /api/public/job-postings?category=BACKEND&career=NEW (BE #134). 로그인 없이 부를 수 있다.
// 연결할 때: apiClient.get<JobPostingFile>('/api/public/job-postings', { params: { category, career } })
export async function getJobPostingFile(
  category: JobCategory,
  career: JobCareer,
): Promise<JobPostingFile> {
  return getSampleJobPostingFile(category, career)
}

// GET /api/public/job-postings/stacks (예정). 필터 창에 보여 줄 기술스택 목록
export async function getJobStacks(): Promise<string[]> {
  return getSampleJobStacks()
}
