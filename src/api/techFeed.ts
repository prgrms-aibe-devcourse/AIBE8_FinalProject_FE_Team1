import { apiClient } from './client'
import type { CursorResponse } from './cursorResponse'
import {
  getKeywordGroups,
  type Keyword,
  type KeywordGroup,
  type NewsArticle,
} from './news'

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
  // 인기글. 최대 30개, 인기 순위순
  top: HackerNewsItem[]
  // 최신글. 최대 50개, 최신순
  latest: HackerNewsItem[]
}

// 서버가 주는 HN 글 하나 (BE HnItemResponse). 화면 모양(HackerNewsItem)과 시각 필드 이름이 다르다
type HackerNewsItemResponse = {
  hnId: number
  title: string
  link: string
  discussionLink: string | null
  // 발행 시각. 화면에서는 다른 글과 이름을 맞춰 date로 쓴다
  postedAt: string
  // 인기 순위 (1부터). 인기글이 아니면 null. 서버가 순위순으로 주므로 화면에서는 쓰지 않는다
  topRank: number | null
}

// GET /api/public/tech-feeds/geeknews/articles?cursor= (FEED-02). 로그인 없이 부를 수 있다. 최근 7일, 최신순으로 20개씩
// cursor: 첫 페이지는 비우고, 다음 페이지는 앞 응답의 nextCursor를 그대로 넣는다
export async function getGeekNewsArticles(
  cursor?: string,
): Promise<CursorResponse<GeekNewsArticle>> {
  const response = await apiClient.get<CursorResponse<GeekNewsArticle>>(
    '/api/public/tech-feeds/geeknews/articles',
    { params: { cursor } },
  )
  return response.data
}

// HN은 개수가 정해져 있어 커서 없이 한 번에 받는다
// GET /api/public/tech-feeds/hacker-news/top (FEED-02). 로그인 없이 부를 수 있다. 인기글 최대 30개, 인기 순위순
export async function getHackerNewsTop(): Promise<HackerNewsItem[]> {
  const response = await apiClient.get<HackerNewsItemResponse[]>(
    '/api/public/tech-feeds/hacker-news/top',
  )
  return response.data.map(toHackerNewsItem)
}

// GET /api/public/tech-feeds/hacker-news/latest (FEED-02). 로그인 없이 부를 수 있다. 최신글 최대 50개, 최신순
export async function getHackerNewsLatest(): Promise<HackerNewsItem[]> {
  const response = await apiClient.get<HackerNewsItemResponse[]>(
    '/api/public/tech-feeds/hacker-news/latest',
  )
  return response.data.map(toHackerNewsItem)
}

// 서버의 postedAt을 화면이 쓰는 date로 바꾼다
function toHackerNewsItem(item: HackerNewsItemResponse): HackerNewsItem {
  return {
    hnId: item.hnId,
    title: item.title,
    link: item.link,
    discussionLink: item.discussionLink,
    date: item.postedAt,
  }
}

// ─── 테크 피드 키워드 구독 (techfeed/subscription 폴더의 keywords·subscribed 파일) ───

// 내 테크 피드 구독 (BE MyTechFeedSubscriptionsResponse). 뉴스 구독과 따로 센다 (POL-FEED-19 · 23)
export type TechFeedSubscriptions = {
  // 구독할 수 있는 최대 개수 (10)
  limit: number
  // userAdded: 기본 목록에 없던 단어를 직접 써서 구독했는지
  subscriptions: (Keyword & { userAdded: boolean })[]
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

// GET /api/public/keywords. 로그인 없이 부를 수 있다. 뉴스 키워드 파일과 같은 목록이라 뉴스 함수를 그대로 쓴다
export async function getTechFeedKeywordGroups(): Promise<KeywordGroup[]> {
  return getKeywordGroups()
}

// GET /api/tech-feeds/subscriptions. 로그인이 필요하다 (비로그인 401). 내가 구독한 키워드와 최대 개수
export async function getMyTechFeedSubscriptions(): Promise<TechFeedSubscriptions> {
  const response = await apiClient.get<TechFeedSubscriptions>(
    '/api/tech-feeds/subscriptions',
  )
  return response.data
}

// POST /api/tech-feeds/subscriptions { word }. 로그인이 필요하다.
// 새로 구독하면 201, 이미 구독했으면 200 (둘 다 성공).
// 목록에 없는 단어도 받고, 별칭(Anthropic)을 보내면 대표 단어(앤트로픽)를 돌려준다.
// 실패: 10개를 넘으면 409 SUBSCRIPTION_LIMIT_EXCEEDED_EXCEPTION, 쓸 수 없는 단어면 400과 이유(message)
export async function createTechFeedSubscription(
  word: string,
): Promise<Keyword> {
  const response = await apiClient.post<Keyword>(
    '/api/tech-feeds/subscriptions',
    { word },
  )
  return response.data
}

// DELETE /api/tech-feeds/subscriptions/{keywordId}. 로그인이 필요하다. 구독이 없어도 204 (성공)
export async function deleteTechFeedSubscription(
  keywordId: number,
): Promise<void> {
  await apiClient.delete(`/api/tech-feeds/subscriptions/${keywordId}`)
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

// GET /api/tech-feeds/subscriptions/blocks. 로그인이 필요하다 (비로그인 401).
// 구독한 키워드마다 최신 글 5개와 전체 글 수를 구독한 순서대로 준다. 구독이 없으면 빈 목록
export async function getTechFeedSubscribedBlocks(): Promise<
  TechFeedSubscribedBlock[]
> {
  const response = await apiClient.get<TechFeedSubscribedBlock[]>(
    '/api/tech-feeds/subscriptions/blocks',
  )
  return response.data
}

// GET /api/tech-feeds/subscriptions/{keywordId}/articles?cursor=. 로그인이 필요하다.
// 한 키워드의 글 전체를 최신순으로 20개씩 준다 (블록의 5개 포함). 구독하지 않은 키워드면 404.
// 변수 이름에 마우스를 올리면 뜨는 창이 스크롤할 때마다 부른다.
// cursor: 첫 페이지는 비우고, 다음 페이지는 앞 응답의 nextCursor를 그대로 넣는다
export async function getTechFeedKeywordArticles(
  keywordId: number,
  cursor?: string,
): Promise<CursorResponse<TechFeedSubscribedArticle>> {
  const response = await apiClient.get<
    CursorResponse<TechFeedSubscribedArticle>
  >(`/api/tech-feeds/subscriptions/${keywordId}/articles`, {
    params: { cursor },
  })
  return response.data
}
