import type { JobCategory } from '../../api/job'

const DEVELOPMENT_FOLDER_NAME = 'dev'
const OTHER_FOLDER_NAME = 'etc'

// 직무 파일 10개. 직무마다 폴더와 이름이 정해져 있다 (BE JobGroup·JobCategory와 같다).
// 직무는 정해져 있어서 폴더 목록 API를 부르지 않고 여기 둔다
export const JOB_FILES: {
  category: JobCategory
  // 화면에 보여 줄 이름
  name: string
  // 탐색기에 보일 파일 이름 (확장자 빼고)
  fileName: string
  folderName: string
}[] = [
  {
    category: 'BACKEND',
    name: '백엔드',
    fileName: 'backend',
    folderName: DEVELOPMENT_FOLDER_NAME,
  },
  {
    category: 'FRONTEND',
    name: '프론트엔드',
    fileName: 'frontend',
    folderName: DEVELOPMENT_FOLDER_NAME,
  },
  {
    category: 'MOBILE',
    name: '모바일',
    fileName: 'mobile',
    folderName: DEVELOPMENT_FOLDER_NAME,
  },
  {
    category: 'DATA_AI',
    name: '데이터·AI',
    fileName: 'data-ai',
    folderName: DEVELOPMENT_FOLDER_NAME,
  },
  {
    category: 'INFRA_SECURITY',
    name: '인프라·보안',
    fileName: 'infra-security',
    folderName: DEVELOPMENT_FOLDER_NAME,
  },
  {
    category: 'PRODUCT',
    name: '기획·PM',
    fileName: 'product',
    folderName: OTHER_FOLDER_NAME,
  },
  {
    category: 'DESIGN',
    name: '디자인',
    fileName: 'design',
    folderName: OTHER_FOLDER_NAME,
  },
  {
    category: 'MARKETING',
    name: '마케팅',
    fileName: 'marketing',
    folderName: OTHER_FOLDER_NAME,
  },
  {
    category: 'SALES',
    name: '영업',
    fileName: 'sales',
    folderName: OTHER_FOLDER_NAME,
  },
  {
    category: 'MANAGEMENT',
    name: '경영지원',
    fileName: 'management',
    folderName: OTHER_FOLDER_NAME,
  },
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

// 채용공고 파일의 경로. 모든 폴더 구조 테마에서 같은 .md 파일이다 (예: src/jobs/dev/backend.md)
export function toJobFilePath(
  jobsFolderPath: string,
  category: JobCategory,
): string {
  const file = JOB_FILES.find((item) => item.category === category)
  return `${jobsFolderPath}/${file?.folderName}/${file?.fileName}.md`
}

// 경로로 채용공고 파일의 직무를 찾는다. 채용공고 파일이 아니면 undefined
export function findJobCategory(
  jobsFolderPath: string,
  path: string,
): JobCategory | undefined {
  return JOB_FILES.find(
    ({ category }) => toJobFilePath(jobsFolderPath, category) === path,
  )?.category
}

// 직무 이름 (예: 백엔드)
export function toJobCategoryName(category: JobCategory): string {
  return JOB_FILES.find((item) => item.category === category)?.name ?? ''
}

// 개발 직무인지. 기술스택은 개발 직무 공고에만 있다
export function isDevelopmentJob(category: JobCategory): boolean {
  return JOB_FILES.some(
    (item) =>
      item.category === category && item.folderName === DEVELOPMENT_FOLDER_NAME,
  )
}
