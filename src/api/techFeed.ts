import type { CursorResponse } from './cursorResponse'
import type { NewsArticle } from './news'
import {
  getSampleGeekNewsPage,
  getSampleHackerNewsLatest,
  getSampleHackerNewsTop,
} from '../domains/techfeed/sampleTechFeed'
import {
  getSampleMyTechFeedSubscriptions,
  getSampleKeywordArticlesPage,
  getSampleSubscribedBlocks,
  getSampleTechFeedKeywordGroups,
  subscribeSampleKeyword,
  unsubscribeSampleKeyword,
} from '../domains/techfeed/sampleTechFeedSubscription'
import type { Keyword, KeywordGroup } from './news'

// GeekNews 글 하나. 뉴스 기사와 같은 모양(NewsResponse)을 쓴다 (API 명세서 FEED-02, 서비스 정책 POL-FEED-12)
// - content: 요약, link: 원문 주소, source: 'GeekNews'
export type GeekNewsArticle = NewsArticle

// Hacker News 글 하나. 요약이 없고 토론 링크가 있다 (API 명세서 FEED-02 · 03, 서비스 정책 POL-FEED-12)
export type HackerNewsItem = {
  // HN 글 번호. 화면에는 보이지 않고 목록 key로 쓴다
  hnId: number
  title: string
  // 원문 주소. 원문이 없는 글(Ask HN 등)은 토론 링크가 들어 있다
  link: string
  // HN 토론(댓글) 페이지 주소. link와 같으면 null
  discussionLink: string | null
  // 발행 시각 (한국 시간, 예: 2026-12-08T09:00:00)
  date: string
}

// 화면이 들고 있는 Hacker News 파일 안의 두 블록 (서비스 정책 POL-FEED-11)
export type HackerNewsItems = {
  // 인기글. 최대 10개, 인기 순위순
  top: HackerNewsItem[]
  // 최신글. 최대 30개, 최신순
  latest: HackerNewsItem[]
}

// 백엔드 테크 피드 API가 생기면 아래 세 함수 안만 apiClient 호출로 바꾼다 (#98)
// GET /api/public/tech-feeds/geeknews/articles?cursor= (FEED-02). 최근 7일, 최신순으로 20개씩
export async function getGeekNewsArticles(
  cursor?: string,
): Promise<CursorResponse<GeekNewsArticle>> {
  return getSampleGeekNewsPage(cursor)
}

// HN은 개수가 정해져 있어 커서 없이 한 번에 받는다
// GET /api/public/tech-feeds/hacker-news/top (FEED-02). 인기글 최대 10개, 인기 순위순
export async function getHackerNewsTop(): Promise<HackerNewsItem[]> {
  return getSampleHackerNewsTop()
}

// GET /api/public/tech-feeds/hacker-news/latest (FEED-02). 최신글 최대 30개, 최신순
export async function getHackerNewsLatest(): Promise<HackerNewsItem[]> {
  return getSampleHackerNewsLatest()
}

// ─── 테크 피드 키워드 구독 (techfeed/subscription 폴더의 keywords·subscribed 파일) ───

// 내 테크 피드 구독 (BE MyTechFeedSubscriptionsResponse). 뉴스 구독과 따로 센다 (POL-FEED-19 · 23)
export type TechFeedSubscriptions = {
  // 구독할 수 있는 최대 개수 (10)
  limit: number
  subscriptions: Keyword[]
}

// 구독한 키워드가 들어간 테크 피드 글 하나. GeekNews 글과 HN 글이 섞여 최신순으로 온다.
// GeekNews는 요약(content)이 있고 토론 링크가 없다. HN은 요약이 없고 토론 링크가 있다
export type TechFeedSubscribedArticle = {
  // 출처. id는 출처마다 따로 매겨지므로 목록에서는 출처 + id로 구분한다
  source: 'GeekNews' | 'Hacker News'
  id: number
  title: string
  // 요약. HN 글은 null
  content: string | null
  // 원문 주소. 원문이 없는 HN 글(Ask HN)은 토론 링크
  link: string
  // HN 토론 페이지 주소. GeekNews 글이거나 link와 같으면 null
  discussionLink: string | null
  // 발행 시각 (한국 시간, 예: 2026-12-08T09:00:00)
  date: string
}

// 백엔드에 연결할 때 아래 함수 안만 apiClient 호출로 바꾼다
// GET /api/public/keywords. 뉴스 키워드 파일과 같은 목록이라, 연결할 때는 api/news.ts의 getKeywordGroups()를 부른다.
// 지금은 샘플 구독 API와 키워드 id를 맞추려고 샘플 목록을 쓴다
export async function getTechFeedKeywordGroups(): Promise<KeywordGroup[]> {
  return getSampleTechFeedKeywordGroups()
}

// GET /api/tech-feeds/subscriptions. 로그인 필요. 내가 구독한 키워드와 최대 개수
export async function getMyTechFeedSubscriptions(): Promise<TechFeedSubscriptions> {
  return getSampleMyTechFeedSubscriptions()
}

// POST /api/tech-feeds/subscriptions { word }. 이미 구독한 키워드면 200, 새로 구독하면 201.
// 이미 10개면 409 SUBSCRIPTION_LIMIT_EXCEEDED_EXCEPTION
export async function createTechFeedSubscription(
  word: string,
): Promise<Keyword> {
  return subscribeSampleKeyword(word)
}

// DELETE /api/tech-feeds/subscriptions/{keywordId} (204)
export async function deleteTechFeedSubscription(
  keywordId: number,
): Promise<void> {
  unsubscribeSampleKeyword(keywordId)
}

// 구독한 키워드 하나의 블록: 최신 글 몇 개 + 전체 글 수. 구독한 글 파일에 키워드마다 배열 하나로 보인다
export type TechFeedSubscribedBlock = {
  keywordId: number
  word: string
  // 이 키워드가 들어간 글 전체 수. 블록에 보이는 글보다 많으면 "더 보기" 줄에 남은 수가 보인다
  totalCount: number
  // 최신 글 (최대 BLOCK_SIZE개)
  articles: TechFeedSubscribedArticle[]
}

// ※ 아래 두 API는 아직 백엔드에 없다. 지금 백엔드(GET /api/tech-feeds/subscriptions/articles)는
//   HN 글(HnItemResponse)을 키워드 구분 없이 섞어서 준다. GeekNews 글도 넣고 키워드별로 나눠 주도록 바꿔야 한다
// GET /api/tech-feeds/subscriptions/blocks (예정). 구독한 키워드마다 최신 글 5개와 전체 글 수, 키워드 목록 순서대로
export async function getTechFeedSubscribedBlocks(): Promise<
  TechFeedSubscribedBlock[]
> {
  return getSampleSubscribedBlocks()
}

// GET /api/tech-feeds/subscriptions/{keywordId}/articles?cursor= (예정). 한 키워드의 글 전체, 최신순으로 20개씩.
// 변수 이름에 마우스를 올리면 뜨는 창이 스크롤할 때마다 부른다
export async function getTechFeedKeywordArticles(
  keywordId: number,
  cursor?: string,
): Promise<CursorResponse<TechFeedSubscribedArticle>> {
  return getSampleKeywordArticlesPage(keywordId, cursor)
}
