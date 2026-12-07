import type { CursorResponse } from '../../api/cursorResponse'
import type { TechBlogArticle } from '../../api/techBlog'

// 백엔드 기술 블로그 API를 연결하기 전까지 화면에 보여줄 샘플 데이터.
// api/techBlog.ts가 서버 대신 이 파일의 함수를 부른다. 서버와 같은 모양(20개씩, 커서)으로 돌려준다
// 회사 9곳과 글은 모두 예시다. 실제 수집 대상은 서비스 정책(기술 블로그)을 따른다

// 한 번에 주는 글 수 (서비스 정책 POL-BLOG-07)
const PAGE_SIZE = 20

// 샘플 회사 이름과 블로그 주소 (링크는 예시 주소)
const SAMPLE_COMPANIES = [
  { name: '토스', url: 'https://toss.tech/article' },
  { name: '우아한형제들', url: 'https://techblog.woowahan.com' },
  { name: '카카오', url: 'https://tech.kakao.com/posts' },
  { name: '네이버', url: 'https://d2.naver.com/helloworld' },
  { name: '라인', url: 'https://techblog.lycorp.co.jp/ko' },
  { name: '당근', url: 'https://medium.com/daangn' },
  { name: '뱅크샐러드', url: 'https://blog.banksalad.com/tech' },
  { name: '쿠팡', url: 'https://medium.com/coupang-engineering' },
  { name: '컬리', url: 'https://helloworld.kurly.com/blog' },
]

// 샘플 글 주제. 회사를 돌아가며 붙인다
const SAMPLE_TOPICS = [
  [
    '대규모 트래픽에서 Redis 캐시 전략 바꾸기',
    '조회가 몰리는 목록 API의 캐시 키를 나눈 과정을 정리했다.',
  ],
  [
    'Kotlin 코루틴으로 배치 시간 절반 줄이기',
    '순차 호출을 병렬로 바꾸며 겪은 문제와 해결 방법.',
  ],
  [
    '검색 랭킹 모델 A/B 테스트 회고',
    '오프라인 지표와 온라인 지표가 다르게 움직인 이유.',
  ],
  [
    '모놀리스에서 MSA로, 3년의 기록',
    '서비스를 나누며 정한 기준과 되돌린 결정들.',
  ],
  ['프론트엔드 빌드 시간 70% 줄이기', '번들러를 바꾸고 캐시를 나눈 과정.'],
]

// 글 수. 50개라 스크롤하면 20 → 40 → 50개로 늘어난다
const SAMPLE_ARTICLE_COUNT = 50

// 앞에 있는 글일수록 최신이다 (toSampleDate)
const SAMPLE_ARTICLES: TechBlogArticle[] = Array.from(
  { length: SAMPLE_ARTICLE_COUNT },
  (_, index) => {
    const company = SAMPLE_COMPANIES[index % SAMPLE_COMPANIES.length]
    const [title, content] = SAMPLE_TOPICS[index % SAMPLE_TOPICS.length]
    return {
      id: index + 1,
      title: `[샘플] ${title} ${index + 1}`,
      content,
      link: `${company.url}/sample-${index + 1}`,
      source: company.name,
      date: toSampleDate(index),
    }
  },
)

// 기술 블로그 글 목록과 같은 모양. 샘플에서는 커서를 "몇 번째 글부터"인 숫자 글자로 쓴다
// (서버는 다른 값을 주지만, 화면은 커서를 해석하지 않고 그대로 돌려보내므로 상관없다)
export function getSampleTechBlogPage(
  cursor?: string,
): CursorResponse<TechBlogArticle> {
  const start = cursor === undefined ? 0 : Number(cursor)
  const items = SAMPLE_ARTICLES.slice(start, start + PAGE_SIZE)
  const end = start + items.length
  const hasNext = end < SAMPLE_ARTICLES.length
  return { items, nextCursor: hasNext ? String(end) : null, hasNext }
}

// 0번째 글 → 2026-12-08T23:00:00, 1번째 → 20:00 … 하루에 8개씩, 뒤일수록 오래된 시각
function toSampleDate(index: number): string {
  const day = String(8 - Math.floor(index / 8)).padStart(2, '0')
  const hour = String(23 - (index % 8) * 3).padStart(2, '0')
  return `2026-12-${day}T${hour}:00:00`
}
