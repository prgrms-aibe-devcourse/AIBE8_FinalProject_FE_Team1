import type { CursorResponse } from '../../api/cursorResponse'
import type {
  NewsArticle,
  NewsBlock,
  NewsCategoryResponse,
} from '../../api/news'

// 백엔드 뉴스 API를 연결하기 전까지 화면에 보여줄 샘플 데이터.
// api/news.ts가 서버 대신 이 파일의 두 함수를 부른다. 서버와 같은 모양(20개씩, 커서)으로 돌려준다
// 카테고리는 와이어프레임 P-02 a-2의 9개. category·name은 API 명세서 NEWS-01을 따랐다
// (경제·주식·기업인발언은 API 명세서에 아직 없다). 파일 이름은 영어, 확장자는 .tsx
// 실시간 블록의 출처는 이투데이·TechCrunch, 뉴스 블록은 NewsData.io다 (서비스 정책). 링크는 모두 예시 주소

// 한 번에 주는 기사 수 (서비스 정책 NEWS-P03)
const PAGE_SIZE = 20

// id·발행 시각을 붙이기 전의 샘플 기사
type SampleArticle = Omit<NewsArticle, 'id' | 'date'>

type SampleCategory = NewsCategoryResponse & {
  // 실시간_뉴스 블록 기사 (최신순)
  realtime: SampleArticle[]
  // 뉴스 블록 기사 (NewsData.io, 최신순)
  news: SampleArticle[]
}

const SAMPLE_CATEGORIES: SampleCategory[] = [
  {
    category: 'AI',
    name: 'AI',
    fileName: 'ai.tsx',
    realtime: [
      sampleArticle(
        'ai/1',
        '[샘플] 엔비디아, 차세대 AI 칩 공개… 추론 속도 2배',
        '데이터센터용 새 GPU가 공개되며 국내 클라우드 업계도 도입을 검토하고 있다.',
        '이투데이',
      ),
      sampleArticle(
        'ai/2',
        '[샘플] 오픈AI, 기업용 에이전트 기능 정식 출시',
        '사내 문서와 업무 도구를 연결해 반복 업무를 자동으로 처리하는 기능이다.',
        'TechCrunch',
      ),
      sampleArticle(
        'ai/3',
        '[샘플] 국내 AI 스타트업, 한국어 LLM 벤치마크 1위',
        '공개 평가에서 한국어 이해 점수가 해외 모델을 앞섰다.',
        '이투데이',
      ),
      // 20개씩 넘겨 보는 것을 확인할 수 있게 기사를 더 만든다 (실시간 45개 = 3페이지)
      ...repeatedArticles('ai/realtime', 'AI 업계 소식', 42, [
        '이투데이',
        'TechCrunch',
      ]),
    ],
    news: repeatedArticles('ai/news', 'AI 해외 소식', 25, ['NewsData.io 샘플']),
  },
  {
    category: 'DEV',
    name: '개발/기술',
    fileName: 'dev.tsx',
    realtime: [
      sampleArticle(
        'dev/1',
        '[샘플] 자바 새 버전 정식 출시, 가상 스레드 성능 개선',
        '서버 애플리케이션의 동시 처리 성능이 크게 좋아졌다는 평가다.',
        'TechCrunch',
      ),
    ],
    news: repeatedArticles('dev/news', '개발 해외 소식', 3, [
      'NewsData.io 샘플',
    ]),
  },
  {
    category: 'SECURITY',
    name: '보안',
    fileName: 'security.tsx',
    realtime: [
      sampleArticle(
        'security/1',
        '[샘플] 오픈소스 라이브러리 취약점 발견, 긴급 업데이트 권고',
        '널리 쓰이는 로깅 라이브러리에서 원격 코드 실행 취약점이 확인됐다.',
        '이투데이',
      ),
    ],
    news: repeatedArticles('security/news', '보안 해외 소식', 3, [
      'NewsData.io 샘플',
    ]),
  },
  {
    category: 'BIGTECH',
    name: '빅테크/산업',
    fileName: 'bigtech.tsx',
    realtime: [
      sampleArticle(
        'bigtech/1',
        '[샘플] 빅테크 3사, 클라우드 매출 나란히 두 자릿수 성장',
        'AI 서비스 수요가 늘면서 클라우드 전환이 빨라지고 있다.',
        'TechCrunch',
      ),
    ],
    news: [],
  },
  {
    category: 'STARTUP',
    name: '스타트업/투자',
    fileName: 'startup.tsx',
    realtime: [
      sampleArticle(
        'startup/1',
        '[샘플] AI 스타트업, 시리즈 B 300억 원 투자 유치',
        '기업용 문서 검색 서비스로 국내외 고객사를 늘리고 있다.',
        '이투데이',
      ),
    ],
    news: [],
  },
  {
    category: 'ECONOMY',
    name: '경제',
    fileName: 'economy.tsx',
    realtime: [
      sampleArticle(
        'economy/1',
        '[샘플] 원·달러 환율 소폭 하락 출발',
        '미국 금리 동결 기대감이 커지면서 환율이 하락세로 출발했다.',
        '이투데이',
      ),
    ],
    news: [],
  },
  {
    category: 'STOCK',
    name: '주식',
    fileName: 'stock.tsx',
    realtime: [
      sampleArticle(
        'stock/1',
        '[샘플] 코스피 장 초반 강보합, 반도체 대형주 상승',
        '외국인 매수세가 이어지며 지수가 이틀 연속 반등을 시도하고 있다.',
        '이투데이',
      ),
    ],
    news: [],
  },
  {
    category: 'CEO',
    name: '기업인발언',
    fileName: 'ceo.tsx',
    realtime: [
      sampleArticle(
        'ceo/1',
        '[샘플] "AI는 모든 소프트웨어를 다시 쓰게 만들 것"',
        '한 빅테크 CEO가 개발자 행사 기조연설에서 이렇게 말했다.',
        'TechCrunch',
      ),
    ],
    news: [],
  },
  {
    category: 'ETC',
    name: '기타',
    fileName: 'etc.tsx',
    realtime: [
      sampleArticle(
        'etc/1',
        '[샘플] 개발자 커뮤니티 연말 행사 참가 신청 시작',
        '올해는 온라인과 오프라인을 함께 진행한다.',
        '이투데이',
      ),
    ],
    news: [],
  },
]

// 카테고리마다 기사에 id와 발행 시각을 붙여 둔 목록 (아래 함수 두 개가 쓴다)
const NUMBERED_CATEGORIES = numberArticles(SAMPLE_CATEGORIES)

// NEWS-01 카테고리 파일 목록과 같은 모양
export function getSampleNewsCategories(): NewsCategoryResponse[] {
  return NUMBERED_CATEGORIES.map(({ category, name, fileName }) => ({
    category,
    name,
    fileName,
  }))
}

// NEWS-02 카테고리 기사 목록과 같은 모양. 샘플에서는 커서를 "몇 번째 기사부터"인 숫자 글자로 쓴다
// (서버는 다른 값을 주지만, 화면은 커서를 해석하지 않고 그대로 돌려보내므로 상관없다)
export function getSampleNewsPage(
  category: string,
  block: NewsBlock,
  cursor?: string,
): CursorResponse<NewsArticle> {
  const target = NUMBERED_CATEGORIES.find(
    (sample) => sample.category === category,
  )
  const articles =
    (block === 'REALTIME' ? target?.realtime : target?.news) ?? []
  const start = cursor === undefined ? 0 : Number(cursor)
  const items = articles.slice(start, start + PAGE_SIZE)
  const end = start + items.length
  const hasNext = end < articles.length
  return { items, nextCursor: hasNext ? String(end) : null, hasNext }
}

// 샘플 기사 하나 만들기. link는 예시 주소, id와 발행 시각은 numberArticles가 붙인다
function sampleArticle(
  path: string,
  title: string,
  content: string,
  source: string,
): SampleArticle {
  return { title, content, link: `https://example.com/news/${path}`, source }
}

// 같은 모양의 샘플 기사를 count개 만든다. 언론사는 sources를 돌아가며 쓴다
function repeatedArticles(
  path: string,
  topic: string,
  count: number,
  sources: string[],
): SampleArticle[] {
  return Array.from({ length: count }, (_, index) =>
    sampleArticle(
      `${path}/${index + 1}`,
      `[샘플] ${topic} ${index + 1}`,
      `${topic} ${index + 1}번째 샘플 기사의 요약이다.`,
      sources[index % sources.length],
    ),
  )
}

// 모든 샘플 기사에 1부터 id를 붙이고, 앞에 있는 기사일수록 최신이 되게 발행 시각을 붙인다.
// 뉴스 블록은 12시간 늦게 들어오는 기사라 실시간보다 하루 앞 날짜로 둔다
function numberArticles(categories: SampleCategory[]) {
  let articleCount = 0
  const withIdAndDate = (articles: SampleArticle[], day: string) =>
    articles.map((article, index): NewsArticle => {
      articleCount += 1
      return {
        ...article,
        id: articleCount,
        date: `${day}T${toTime(index)}`,
      }
    })

  return categories.map((category) => ({
    ...category,
    realtime: withIdAndDate(category.realtime, '2026-12-08'),
    news: withIdAndDate(category.news, '2026-12-07'),
  }))
}

// 0번째 기사 → 23:59:00, 1번째 → 23:58:00 … 순서가 뒤일수록 오래된 시각
function toTime(index: number): string {
  const minutesBeforeMidnight = index + 1
  const totalMinutes = 24 * 60 - minutesBeforeMidnight
  const hour = String(Math.floor(totalMinutes / 60)).padStart(2, '0')
  const minute = String(totalMinutes % 60).padStart(2, '0')
  return `${hour}:${minute}:00`
}
