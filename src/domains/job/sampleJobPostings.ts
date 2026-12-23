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

const SAMPLE_POSTINGS: SamplePosting[] = [
  // 백엔드
  {
    category: 'BACKEND',
    careers: ['NEW'],
    regions: ['서울'],
    company: '데브웨이브',
    title: '백엔드 개발자 (신입)',
    deadline: '2027-01-15',
    stacks: ['Java', 'Spring', 'JPA', 'MySQL'],
  },
  {
    category: 'BACKEND',
    careers: ['NEW', 'EXPERIENCED'],
    regions: ['서울', '원격'],
    company: '루프랩',
    title: 'Spring 서버 개발자',
    deadline: '2027-01-08',
    stacks: ['Kotlin', 'Spring', 'Redis', 'AWS'],
  },
  {
    category: 'BACKEND',
    careers: ['NEW'],
    regions: ['경기'],
    company: '판교소프트',
    title: '결제 서비스 백엔드 개발',
    deadline: '2027-01-20',
    stacks: ['Java', 'Spring', 'MySQL', 'Docker'],
  },
  {
    category: 'BACKEND',
    careers: ['NEW'],
    regions: ['서울'],
    company: '오픈마켓플러스',
    title: '커머스 API 개발자 (주니어)',
    deadline: null,
    stacks: ['Java', 'JPA', 'Redis'],
  },
  {
    category: 'BACKEND',
    careers: ['EXPERIENCED'],
    regions: ['서울'],
    company: '핀트리',
    title: '백엔드 리드 엔지니어',
    deadline: '2027-02-01',
    stacks: ['Kotlin', 'Spring', 'Kubernetes', 'AWS'],
  },
  {
    category: 'BACKEND',
    careers: ['NEW', 'EXPERIENCED'],
    regions: ['대전'],
    company: '한빛데이터',
    title: '데이터 플랫폼 서버 개발',
    deadline: '2027-01-11',
    stacks: ['Java', 'Spring', 'MySQL'],
  },
  {
    category: 'BACKEND',
    careers: ['EXPERIENCED'],
    regions: ['부산', '원격'],
    company: '해운대테크',
    title: '물류 시스템 백엔드 (3년 이상)',
    deadline: null,
    stacks: ['Java', 'Spring', 'Docker', 'AWS'],
  },
  {
    category: 'BACKEND',
    careers: ['NEW'],
    regions: ['인천'],
    company: '스카이포트',
    title: '항공 예약 서버 신입 개발자',
    deadline: '2027-01-30',
    stacks: ['Spring', 'JPA', 'MySQL', 'Redis'],
  },
  // 프론트엔드
  {
    category: 'FRONTEND',
    careers: ['NEW'],
    regions: ['서울'],
    company: '픽셀하우스',
    title: '프론트엔드 개발자 (신입)',
    deadline: '2027-01-12',
    stacks: ['React', 'TypeScript'],
  },
  {
    category: 'FRONTEND',
    careers: ['NEW', 'EXPERIENCED'],
    regions: ['경기', '원격'],
    company: '판교소프트',
    title: '웹 프론트엔드 개발',
    deadline: '2027-01-25',
    stacks: ['React', 'Next.js', 'TypeScript'],
  },
  {
    category: 'FRONTEND',
    careers: ['EXPERIENCED'],
    regions: ['서울'],
    company: '핀트리',
    title: '프론트엔드 테크 리드',
    deadline: null,
    stacks: ['React', 'TypeScript', 'AWS'],
  },
  {
    category: 'FRONTEND',
    careers: ['NEW'],
    regions: ['부산'],
    company: '해운대테크',
    title: '관리자 화면 개발 (주니어)',
    deadline: '2027-02-05',
    stacks: ['React', 'TypeScript', 'Docker'],
  },
  // 클라우드
  {
    category: 'CLOUD',
    careers: ['NEW'],
    regions: ['서울'],
    company: '클라우드베리',
    title: '클라우드 엔지니어 (신입)',
    deadline: '2027-01-18',
    stacks: ['AWS', 'Docker', 'Terraform'],
  },
  {
    category: 'CLOUD',
    careers: ['EXPERIENCED'],
    regions: ['경기'],
    company: '스택브릿지',
    title: 'AWS 인프라 엔지니어',
    deadline: '2027-01-09',
    stacks: ['AWS', 'Kubernetes', 'Terraform'],
  },
  {
    category: 'CLOUD',
    careers: ['NEW', 'EXPERIENCED'],
    regions: ['원격'],
    company: '루프랩',
    title: '클라우드 운영 엔지니어',
    deadline: null,
    stacks: ['AWS', 'Docker', 'Redis'],
  },
  // DevOps
  {
    category: 'DEVOPS',
    careers: ['NEW'],
    regions: ['서울', '경기'],
    company: '스택브릿지',
    title: 'DevOps 엔지니어 (신입)',
    deadline: '2027-01-22',
    stacks: ['Docker', 'Kubernetes', 'AWS'],
  },
  {
    category: 'DEVOPS',
    careers: ['EXPERIENCED'],
    regions: ['서울'],
    company: '데브웨이브',
    title: '플랫폼 엔지니어 (CI/CD)',
    deadline: '2027-01-14',
    stacks: ['Kubernetes', 'Terraform', 'AWS'],
  },
  {
    category: 'DEVOPS',
    careers: ['NEW', 'EXPERIENCED'],
    regions: ['대전'],
    company: '한빛데이터',
    title: 'SRE 엔지니어',
    deadline: null,
    stacks: ['Docker', 'Kubernetes', 'MySQL'],
  },
]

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
