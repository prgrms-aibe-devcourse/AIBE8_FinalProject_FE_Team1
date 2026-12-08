import type { CursorResponse } from './cursorResponse'
import type { NewsArticle } from './news'
import {
  getSampleGeekNewsPage,
  getSampleHackerNewsLatest,
  getSampleHackerNewsTop,
} from '../domains/techfeed/sampleTechFeed'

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
