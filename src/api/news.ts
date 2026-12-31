import { apiClient } from './client'
import type { CursorResponse } from './cursorResponse'

// 기사 하나. 노션 API 명세서의 NewsResponse, 서비스 정책 NEWS-P06과 같은 모양이다.
// 본문은 저장하지도 보여 주지도 않으므로(서비스 정책) 요약·원문 링크·언론사만 있다
export type NewsArticle = {
  // 글 ID. 화면에는 보이지 않고 목록 key로 쓴다
  id: number
  title: string
  // 요약
  content: string
  // 원문 기사 주소
  link: string
  // 언론사 이름 (예: 이투데이, TechCrunch)
  source: string
  // 발행 시각 (한국 시간, 예: 2026-12-08T09:00:00)
  date: string
}

// 카테고리 파일 하나 (API 명세서 NEWS-01 응답의 한 줄)
export type NewsCategoryResponse = {
  // 서버에 보내는 카테고리 값 (예: AI, DEV)
  category: string
  // 화면에 보이는 카테고리 이름 (예: AI, 개발/기술)
  name: string
  // 탐색기에 보이는 파일 이름 (예: ai (확장자 없음, 폴더 구조 테마가 확장자와 대소문자를 붙인다))
  fileName: string
}

// 카테고리 파일 안의 두 블록 (서비스 정책 NEWS-P02)
// - REALTIME: realTimeNews (이투데이·TechCrunch). 먼저 끝까지 불러온다
// - NEWS: news (NewsData.io, 12시간 늦게 들어옴). 실시간을 다 불러온 뒤 이어서 불러온다
export type NewsBlock = 'REALTIME' | 'NEWS'

// GET /api/public/news/categories (NEWS-01). 로그인 없이 부를 수 있다.
// 카테고리 6개를 서버의 선언 순서대로 받는다. DB를 읽지 않고 서버 enum에서 만든다
export async function getNewsCategories(): Promise<NewsCategoryResponse[]> {
  const response = await apiClient.get<NewsCategoryResponse[]>(
    '/api/public/news/categories',
  )
  return response.data
}

// GET /api/public/news?category=&block=&cursor= (NEWS-02). 로그인 없이 부를 수 있고, 한 번에 20개
// cursor: 첫 페이지는 비우고, 다음 페이지는 앞 응답의 nextCursor를 그대로 넣는다.
// cursor가 undefined면 axios가 파라미터를 빼고 보낸다. 서버는 cursor 없는 첫 페이지만 Redis에 캐시한다 (BE #189)
export async function getNewsArticles(
  category: string,
  block: NewsBlock,
  cursor?: string,
): Promise<CursorResponse<NewsArticle>> {
  const response = await apiClient.get<CursorResponse<NewsArticle>>(
    '/api/public/news',
    { params: { category, block, cursor } },
  )
  return response.data
}

// 구독한 키워드 하나의 블록 (BE NewsSubscribedBlockResponse, BE #296). 구독한 기사 파일에 키워드마다 배열 하나로 보인다
export type SubscribedNewsBlock = {
  keywordId: number
  word: string
  // 이 키워드가 붙은 기사 전체 수. 블록에 보이는 5개보다 많으면 "더 보기" 줄에 남은 수가 보인다
  totalCount: number
  // 최신 기사 (최대 5개)
  articles: NewsArticle[]
}

// GET /api/news/subscriptions/blocks (BE #296, KEYWORD-05). 로그인이 필요하다 (비로그인 401).
// 구독한 키워드마다 최신 기사 5개와 전체 수를 구독한 순서대로 준다. 구독이 없으면 빈 목록
export async function getSubscribedNewsBlocks(): Promise<
  SubscribedNewsBlock[]
> {
  const response = await apiClient.get<SubscribedNewsBlock[]>(
    '/api/news/subscriptions/blocks',
  )
  return response.data
}

// GET /api/news/subscriptions/{keywordId}/articles?cursor= (BE #296, KEYWORD-05). 로그인이 필요하고, 한 번에 20개.
// 한 키워드의 기사 전체를 최신순으로 준다 (블록의 5개 포함). 구독하지 않은 키워드면 404.
// 구독한 기사 파일의 변수 이름에 마우스를 올리면 뜨는 창이 스크롤할 때마다 부른다.
// cursor: 첫 페이지는 비우고, 다음 페이지는 앞 응답의 nextCursor를 그대로 넣는다
export async function getSubscribedKeywordNews(
  keywordId: number,
  cursor?: string,
): Promise<CursorResponse<NewsArticle>> {
  const response = await apiClient.get<CursorResponse<NewsArticle>>(
    `/api/news/subscriptions/${keywordId}/articles`,
    { params: { cursor } },
  )
  return response.data
}

// 구독할 수 있는 키워드 하나 (KEYWORD-04)
export type Keyword = {
  // 구독, 해제할 때 쓰는 키워드 id
  keywordId: number
  // 화면에 보이는 단어 (예: GPT, 엔비디아)
  word: string
}

// 한 카테고리의 키워드 묶음 (BE KeywordFileResponse)
export type KeywordGroup = {
  // 카테고리 값 (예: AI, DEV). 이름은 카테고리 목록(NewsCategoryResponse.name)에서 찾는다
  category: string
  keywords: Keyword[]
}

// 내가 구독한 키워드 하나 (BE MySubscriptionsResponse.SubscriptionItem)
export type MySubscription = {
  keywordId: number
  word: string
  // 직접 쓴 단어(userAdded)는 카테고리가 없어 null
  category: string | null
  // 기본 목록에 없던 단어를 직접 써서 구독했는지 (KEYWORD-P10)
  userAdded: boolean
}

// 내 구독 목록과 최대 개수 (BE MySubscriptionsResponse)
export type MySubscriptions = {
  // 구독할 수 있는 최대 개수 (10)
  limit: number
  subscriptions: MySubscription[]
}

// GET /api/public/keywords (KEYWORD-04). 로그인 없이 부를 수 있다.
// 카테고리별로 구독할 수 있는 키워드를 준다. 서버는 앱이 뜰 때 한 번 만든 목록을 그대로 준다
export async function getKeywordGroups(): Promise<KeywordGroup[]> {
  const response = await apiClient.get<KeywordGroup[]>('/api/public/keywords')
  return response.data
}

// GET /api/subscriptions (KEYWORD-04). 로그인이 필요하다 (비로그인 401)
export async function getMySubscriptions(): Promise<MySubscriptions> {
  const response = await apiClient.get<MySubscriptions>('/api/subscriptions')
  return response.data
}

// POST /api/subscriptions { word } (KEYWORD-04). 로그인이 필요하다.
// 새로 구독하면 201, 이미 구독했으면 200 (둘 다 성공).
// 목록에 없는 단어도 받고, 별칭(Anthropic)을 보내면 대표 단어(앤트로픽)를 돌려준다.
// 실패: 10개를 넘으면 409 SUBSCRIPTION_LIMIT_EXCEEDED_EXCEPTION, 쓸 수 없는 단어면 400과 이유(message)
export async function createSubscription(word: string): Promise<Keyword> {
  const response = await apiClient.post<Keyword>('/api/subscriptions', { word })
  return response.data
}

// DELETE /api/subscriptions/{keywordId} (KEYWORD-04). 로그인이 필요하다. 구독이 없어도 204 (성공)
export async function deleteSubscription(keywordId: number): Promise<void> {
  await apiClient.delete(`/api/subscriptions/${keywordId}`)
}
