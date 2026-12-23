import type { JobCareer, JobCategory } from '../../api/job'

// 채용공고 파일 하나가 가리키는 것: 어느 직군 폴더의 어느 경력 파일인지
export type JobFile = {
  category: JobCategory
  career: JobCareer
}

// 직군 폴더 (BE JobCategory의 이름·폴더 이름과 같다). 직군은 정해져 있어서 폴더 목록 API를 부르지 않고 여기 둔다
export const JOB_CATEGORY_FOLDERS: {
  category: JobCategory
  name: string
  folderName: string
}[] = [
  { category: 'BACKEND', name: '백엔드', folderName: 'backend' },
  { category: 'FRONTEND', name: '프론트엔드', folderName: 'frontend' },
  { category: 'CLOUD', name: '클라우드', folderName: 'cloud' },
  { category: 'DEVOPS', name: 'DevOps', folderName: 'devops' },
]

// 경력 파일. 모든 폴더 구조 테마에서 같은 .md 파일이다 (예: src/jobs/backend/junior.md)
export const JOB_CAREER_FILES: {
  career: JobCareer
  name: string
  fileName: string
}[] = [
  { career: 'NEW', name: '신입', fileName: 'junior.md' },
  { career: 'EXPERIENCED', name: '경력', fileName: 'senior.md' },
]

// 필터 창의 지역 칩. BE JobRegion 순서와 같다
export const JOB_REGIONS = [
  '서울',
  '경기',
  '인천',
  '부산',
  '대전',
  '원격',
  '기타',
]

export function toJobFilePath(jobsFolderPath: string, file: JobFile): string {
  const folder = JOB_CATEGORY_FOLDERS.find(
    (item) => item.category === file.category,
  )
  const careerFile = JOB_CAREER_FILES.find(
    (item) => item.career === file.career,
  )
  return `${jobsFolderPath}/${folder?.folderName}/${careerFile?.fileName}`
}

// 직군 4개 × 경력 2개 = 파일 8개
export const JOB_FILES: JobFile[] = JOB_CATEGORY_FOLDERS.flatMap(
  ({ category }) =>
    JOB_CAREER_FILES.map(({ career }) => ({ category, career })),
)

// 경로로 채용공고 파일을 찾는다. 채용공고 파일이 아니면 undefined
export function findJobFile(
  jobsFolderPath: string,
  path: string,
): JobFile | undefined {
  return JOB_FILES.find((file) => toJobFilePath(jobsFolderPath, file) === path)
}

// 화면 제목 (예: 백엔드 · 신입)
export function toJobFileTitle(file: JobFile): string {
  const folder = JOB_CATEGORY_FOLDERS.find(
    (item) => item.category === file.category,
  )
  const careerFile = JOB_CAREER_FILES.find(
    (item) => item.career === file.career,
  )
  return `${folder?.name} · ${careerFile?.name}`
}
