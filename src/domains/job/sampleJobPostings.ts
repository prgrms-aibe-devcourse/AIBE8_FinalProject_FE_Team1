import type {
  JobCareer,
  JobCategory,
  JobPosting,
  JobPostingFile,
} from '../../api/job'
import { JOB_REGIONS } from './jobFiles'

// 백엔드에 기술스택이 생기기 전까지 쓰는 샘플 채용공고 (#229).
// 회사 이름은 지어낸 이름이고, 링크는 사람인에서 그 이름을 검색하는 주소다

// 필터 창의 기술스택 칩 (GET /api/public/job-postings/stacks가 생기면 그 응답으로 바꾼다)
const SAMPLE_STACKS = [
  'Java',
  'Spring',
  'Kotlin',
  'JPA',
  'Docker',
  'AWS',
  'MySQL',
  'Redis',
  'React',
  'TypeScript',
  'Next.js',
  'Kubernetes',
  'Terraform',
]

type SamplePosting = Omit<JobPosting, 'id' | 'link'> & {
  category: JobCategory
  careers: JobCareer[]
  regions: string[]
}

// 회사와 근무 지역
const SAMPLE_COMPANIES = [
  { company: '데브웨이브', regions: ['서울'] },
  { company: '루프랩', regions: ['서울', '원격'] },
  { company: '판교소프트', regions: ['경기'] },
  { company: '오픈마켓플러스', regions: ['서울'] },
  { company: '핀트리', regions: ['서울'] },
  { company: '한빛데이터', regions: ['대전'] },
  { company: '해운대테크', regions: ['부산', '원격'] },
  { company: '스카이포트', regions: ['인천'] },
  { company: '픽셀하우스', regions: ['서울'] },
  { company: '클라우드베리', regions: ['서울', '경기'] },
  { company: '스택브릿지', regions: ['경기'] },
  { company: '모먼트페이', regions: ['서울'] },
  { company: '그린로지스', regions: ['인천'] },
  { company: '코드포레스트', regions: ['서울'] },
  { company: '바다게임즈', regions: ['부산'] },
  { company: '넥스트메디', regions: ['대전'] },
  { company: '하루배송', regions: ['서울'] },
  { company: '비트가든', regions: ['경기', '원격'] },
  { company: '에듀스파크', regions: ['서울'] },
  { company: '노을스튜디오', regions: ['기타'] },
  { company: '위드트래블', regions: ['서울'] },
  { company: '큐브시큐리티', regions: ['경기'] },
  { company: '라이트하우스랩', regions: ['원격'] },
  { company: '온기커머스', regions: ['서울', '부산'] },
]

// 직군마다 올라오는 공고 종류
const SAMPLE_ROLES: Record<
  JobCategory,
  { title: string; careers: JobCareer[]; stacks: string[] }[]
> = {
  BACKEND: [
    {
      title: '백엔드 개발자 (신입)',
      careers: ['NEW'],
      stacks: ['Java', 'Spring', 'JPA', 'MySQL'],
    },
    {
      title: 'Spring 서버 개발자',
      careers: ['NEW', 'EXPERIENCED'],
      stacks: ['Kotlin', 'Spring', 'Redis', 'AWS'],
    },
    {
      title: '결제 서비스 백엔드 개발자 (3년 이상)',
      careers: ['EXPERIENCED'],
      stacks: ['Java', 'Spring', 'MySQL', 'Docker'],
    },
    {
      title: '주니어 백엔드 엔지니어',
      careers: ['NEW'],
      stacks: ['Java', 'Spring', 'Docker', 'AWS'],
    },
    {
      title: '커머스 API 개발자',
      careers: ['NEW', 'EXPERIENCED'],
      stacks: ['Java', 'JPA', 'Redis'],
    },
    {
      title: '백엔드 리드 엔지니어',
      careers: ['EXPERIENCED'],
      stacks: ['Kotlin', 'Spring', 'Kubernetes', 'AWS'],
    },
    {
      title: 'Kotlin 서버 개발자 (주니어)',
      careers: ['NEW'],
      stacks: ['Kotlin', 'Spring', 'JPA', 'MySQL'],
    },
  ],
  FRONTEND: [
    {
      title: '프론트엔드 개발자 (신입)',
      careers: ['NEW'],
      stacks: ['React', 'TypeScript'],
    },
    {
      title: '웹 프론트엔드 개발자',
      careers: ['NEW', 'EXPERIENCED'],
      stacks: ['React', 'Next.js', 'TypeScript'],
    },
    {
      title: '프론트엔드 테크 리드',
      careers: ['EXPERIENCED'],
      stacks: ['React', 'TypeScript', 'AWS'],
    },
    {
      title: '관리자 화면 개발자 (주니어)',
      careers: ['NEW'],
      stacks: ['React', 'TypeScript', 'Docker'],
    },
    {
      title: '디자인 시스템 엔지니어 (3년 이상)',
      careers: ['EXPERIENCED'],
      stacks: ['React', 'TypeScript', 'Next.js'],
    },
  ],
  CLOUD: [
    {
      title: '클라우드 엔지니어 (신입)',
      careers: ['NEW'],
      stacks: ['AWS', 'Docker', 'Terraform'],
    },
    {
      title: 'AWS 인프라 엔지니어 (3년 이상)',
      careers: ['EXPERIENCED'],
      stacks: ['AWS', 'Kubernetes', 'Terraform'],
    },
    {
      title: '클라우드 운영 엔지니어',
      careers: ['NEW', 'EXPERIENCED'],
      stacks: ['AWS', 'Docker', 'Redis'],
    },
    {
      title: '주니어 클라우드 엔지니어',
      careers: ['NEW'],
      stacks: ['AWS', 'Docker', 'MySQL'],
    },
    {
      title: '클라우드 아키텍트',
      careers: ['EXPERIENCED'],
      stacks: ['AWS', 'Kubernetes', 'Docker', 'Terraform'],
    },
  ],
  DEVOPS: [
    {
      title: 'DevOps 엔지니어 (신입)',
      careers: ['NEW'],
      stacks: ['Docker', 'Kubernetes', 'AWS'],
    },
    {
      title: '플랫폼 엔지니어 (CI/CD)',
      careers: ['EXPERIENCED'],
      stacks: ['Kubernetes', 'Terraform', 'AWS'],
    },
    {
      title: 'SRE 엔지니어',
      careers: ['NEW', 'EXPERIENCED'],
      stacks: ['Docker', 'Kubernetes', 'MySQL'],
    },
    {
      title: '주니어 플랫폼 엔지니어',
      careers: ['NEW'],
      stacks: ['Docker', 'Terraform', 'AWS'],
    },
    {
      title: '배포 자동화 엔지니어 (5년 이상)',
      careers: ['EXPERIENCED'],
      stacks: ['Docker', 'Kubernetes', 'Terraform'],
    },
  ],
}

// 회사 하나가 직군마다 올리는 공고 수
const POSTINGS_PER_COMPANY = 2

// 여섯 개 중 하나는 상시채용(null), 나머지는 2027-01-04부터 45일 안에 흩어진 마감일
function toSampleDeadline(index: number): string | null {
  if (index % 6 === 5) {
    return null
  }
  const deadline = new Date(Date.UTC(2027, 0, 4 + ((index * 7) % 45)))
  return deadline.toISOString().slice(0, 10)
}

// 직군마다 회사 24곳 × 2개 = 48개. 규칙으로 만들어서 새로고침해도 같은 공고가 나온다
const SAMPLE_POSTINGS: SamplePosting[] = (
  Object.keys(SAMPLE_ROLES) as JobCategory[]
).flatMap((category) => {
  const roles = SAMPLE_ROLES[category]
  return SAMPLE_COMPANIES.flatMap(({ company, regions }, companyIndex) =>
    Array.from({ length: POSTINGS_PER_COMPANY }, (_, order) => {
      const index = companyIndex * POSTINGS_PER_COMPANY + order
      return {
        category,
        company,
        regions,
        ...roles[index % roles.length],
        deadline: toSampleDeadline(index),
      }
    }),
  )
})

// 마감일이 가까운 순, 상시채용(null)은 맨 뒤 (백엔드와 같은 순서)
function compareDeadline(a: SamplePosting, b: SamplePosting): number {
  if (a.deadline === b.deadline) return 0
  if (a.deadline === null) return 1
  if (b.deadline === null) return -1
  return a.deadline.localeCompare(b.deadline)
}

function toPosting(sample: SamplePosting, index: number): JobPosting {
  return {
    id: index + 1,
    company: sample.company,
    title: sample.title,
    deadline: sample.deadline,
    link: `https://www.saramin.co.kr/zf_user/search?searchword=${encodeURIComponent(sample.company)}`,
    stacks: sample.stacks,
  }
}

// 백엔드처럼 지역마다 구역을 만든다. 여러 지역 공고는 각 지역에 모두 보이고, 공고가 없는 지역은 뺀다
export function getSampleJobPostingFile(
  category: JobCategory,
  career: JobCareer,
): JobPostingFile {
  const postings = SAMPLE_POSTINGS.map((sample, index) => ({
    sample,
    posting: toPosting(sample, index),
  }))
    .filter(
      ({ sample }) =>
        sample.category === category && sample.careers.includes(career),
    )
    .sort((a, b) => compareDeadline(a.sample, b.sample))
  const regions = JOB_REGIONS.map((region) => ({
    region,
    postings: postings
      .filter(({ sample }) => sample.regions.includes(region))
      .map(({ posting }) => posting),
  })).filter((section) => section.postings.length > 0)
  return { category, career, regions }
}

export function getSampleJobStacks(): string[] {
  return SAMPLE_STACKS
}
