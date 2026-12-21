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

// GET /api/news/subscriptions?cursor= (BE #252, KEYWORD-05). 로그인이 필요하고(비로그인 401), 한 번에 20개.
// 구독한 키워드가 붙은 대표 기사를 실시간과 뉴스 블록 구분 없이 발행 시각 최신순으로 준다. 구독이 없으면 빈 목록
// cursor: 첫 페이지는 비우고, 다음 페이지는 앞 응답의 nextCursor를 그대로 넣는다
export async function getSubscribedNews(
  cursor?: string,
): Promise<CursorResponse<NewsArticle>> {
  const response = await apiClient.get<CursorResponse<NewsArticle>>(
    '/api/news/subscriptions',
    { params: { cursor } },
  )
  return response.data
}
