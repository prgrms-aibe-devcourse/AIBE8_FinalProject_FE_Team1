import type { CursorResponse } from './cursorResponse'
import {
  getSampleNewsCategories,
  getSampleNewsPage,
} from '../domains/news/sampleNews'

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
  // 탐색기에 보이는 파일 이름 (예: ai.tsx)
  fileName: string
}

// 카테고리 파일 안의 두 블록 (서비스 정책 NEWS-P02)
// - REALTIME: realTimeNews (이투데이·TechCrunch). 먼저 끝까지 불러온다
// - NEWS: news (NewsData.io, 12시간 늦게 들어옴). 실시간을 다 불러온 뒤 이어서 불러온다
export type NewsBlock = 'REALTIME' | 'NEWS'

// 백엔드 뉴스 API가 생기면 아래 두 함수 안만 apiClient 호출로 바꾼다
// GET /api/public/news/categories (NEWS-01)
export async function getNewsCategories(): Promise<NewsCategoryResponse[]> {
  return getSampleNewsCategories()
}

// GET /api/public/news?category=&block=&cursor= (NEWS-02). 한 번에 20개
// cursor: 첫 페이지는 비우고, 다음 페이지는 앞 응답의 nextCursor를 그대로 넣는다
export async function getNewsArticles(
  category: string,
  block: NewsBlock,
  cursor?: string,
): Promise<CursorResponse<NewsArticle>> {
  return getSampleNewsPage(category, block, cursor)
}
