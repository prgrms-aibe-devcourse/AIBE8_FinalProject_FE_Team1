import type { CursorResponse } from '../../api/cursorResponse'
import type { GeekNewsArticle, HackerNewsItem } from '../../api/techFeed'

// 백엔드 테크 피드 API를 연결하기 전까지 화면에 보여줄 샘플 데이터.
// api/techFeed.ts가 서버 대신 이 파일의 함수를 부른다. 서버와 같은 모양으로 돌려준다
// 글은 모두 예시다

// 한 번에 주는 GeekNews 글 수 (API 명세서 목록 공통 규칙)
const PAGE_SIZE = 20

// 가장 최신 샘플 글의 시각 (한국 시간 2026-12-08 23:00을 UTC 숫자로)
const LATEST_SAMPLE_TIME = Date.UTC(2026, 11, 8, 23)
const HOUR_MS = 60 * 60 * 1000

// 샘플 GeekNews 글 주제. 돌아가며 붙인다
const SAMPLE_GEEKNEWS_TOPICS = [
  [
    'SQLite로 만든 작은 검색엔진',
    'SQLite FTS5로 검색엔진을 만든 과정을 정리한 글.',
  ],
  [
    '터미널에서 쓰는 Git 도구 모음',
    '로그 보기, 브랜치 정리, 충돌 해결을 돕는 CLI 도구들.',
  ],
  [
    'PostgreSQL 18의 새 기능 정리',
    '비동기 I/O와 가상 생성 컬럼을 중심으로 바뀐 점.',
  ],
  [
    'LLM 에이전트로 코드 리뷰 자동화하기',
    'PR마다 리뷰 코멘트를 남기는 에이전트를 만든 경험.',
  ],
  ['오픈소스 메인테이너의 번아웃', '혼자 프로젝트를 이어 가며 겪은 일과 해법.'],
]

// GeekNews 글 수. 30개라 스크롤하면 20 → 30개로 늘어난다
const SAMPLE_GEEKNEWS_COUNT = 30

// 앞에 있는 글일수록 최신이다 (toSampleDate). 5시간 간격이라 30개가 7일 안에 들어간다
export const SAMPLE_GEEKNEWS: GeekNewsArticle[] = Array.from(
  { length: SAMPLE_GEEKNEWS_COUNT },
  (_, index) => {
    const [title, content] =
      SAMPLE_GEEKNEWS_TOPICS[index % SAMPLE_GEEKNEWS_TOPICS.length]
    return {
      id: index + 1,
      title: `[샘플] ${title} ${index + 1}`,
      content,
      link: `https://example.com/geeknews-sample-${index + 1}`,
      source: 'GeekNews',
      date: toSampleDate(index, 5),
    }
  },
)

// 샘플 HN 글 제목. 'Ask HN'으로 시작하는 글은 원문이 없어 link에 토론 링크가 들어간다 (POL-FEED-07)
const SAMPLE_HACKER_NEWS_TITLES = [
  'Show HN: A tiny SQLite search engine',
  'Ask HN: What are you working on this month?',
  'The hidden cost of microservices',
  'Rust in the Linux kernel, one year later',
  'Why we moved back to a monolith',
]

// 인기글 10개, 최신글 30개 (POL-FEED-04)
const SAMPLE_TOP_COUNT = 10
const SAMPLE_LATEST_COUNT = 30

// HN 글 하나를 만든다. 글 번호(hnId)로 토론 링크를 만든다
function toSampleHackerNewsItem(index: number, hnId: number): HackerNewsItem {
  const title =
    SAMPLE_HACKER_NEWS_TITLES[index % SAMPLE_HACKER_NEWS_TITLES.length]
  const discussionLink = `https://news.ycombinator.com/item?id=${hnId}`
  const isAskHn = title.startsWith('Ask HN')
  return {
    hnId,
    title: `[sample] ${title} ${index + 1}`,
    link: isAskHn ? discussionLink : `https://example.com/hn-sample-${hnId}`,
    discussionLink: isAskHn ? null : discussionLink,
    date: toSampleDate(index, 1),
  }
}

export const SAMPLE_HACKER_NEWS_TOP: HackerNewsItem[] = Array.from(
  { length: SAMPLE_TOP_COUNT },
  (_, index) => toSampleHackerNewsItem(index, 42000000 + index),
)

export const SAMPLE_HACKER_NEWS_LATEST: HackerNewsItem[] = Array.from(
  { length: SAMPLE_LATEST_COUNT },
  (_, index) => toSampleHackerNewsItem(index, 42100000 + index),
)

// GeekNews 글 목록과 같은 모양. 샘플에서는 커서를 "몇 번째 글부터"인 숫자 글자로 쓴다
// (서버는 다른 값을 주지만, 화면은 커서를 해석하지 않고 그대로 돌려보내므로 상관없다)
export function getSampleGeekNewsPage(
  cursor?: string,
): CursorResponse<GeekNewsArticle> {
  const start = cursor === undefined ? 0 : Number(cursor)
  const items = SAMPLE_GEEKNEWS.slice(start, start + PAGE_SIZE)
  const end = start + items.length
  const hasNext = end < SAMPLE_GEEKNEWS.length
  return { items, nextCursor: hasNext ? String(end) : null, hasNext }
}

export function getSampleHackerNewsTop(): HackerNewsItem[] {
  return SAMPLE_HACKER_NEWS_TOP
}

export function getSampleHackerNewsLatest(): HackerNewsItem[] {
  return SAMPLE_HACKER_NEWS_LATEST
}

// index번째 글의 시각. hoursApart시간씩 거꾸로 간다
// 예) hoursApart 5: 0번째 → 2026-12-08T23:00:00, 1번째 → 2026-12-08T18:00:00 …
function toSampleDate(index: number, hoursApart: number): string {
  const time = LATEST_SAMPLE_TIME - index * hoursApart * HOUR_MS
  // toISOString은 '2026-12-08T23:00:00.000Z' 모양. 뒤의 '.000Z'를 떼면 명세서 시각 모양이 된다
  return new Date(time).toISOString().slice(0, 19)
}
