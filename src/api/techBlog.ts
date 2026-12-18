import type { CursorResponse } from './cursorResponse'
import type { NewsArticle } from './news'
import { getSampleTechBlogPage } from '../domains/blog/sampleTechBlog'

// 기술 블로그 글 하나. 뉴스 기사와 같은 모양(NewsResponse)을 쓴다 (API 명세서 기술 블로그 「정해야 할 것 2」)
// - content: 요약, link: 원문 주소, source: 회사 이름
export type TechBlogArticle = NewsArticle

// 백엔드 기술 블로그 API가 생기면 이 함수 안만 apiClient 호출로 바꾼다.
// 9곳의 글을 한 파일(techBlog.tsx)에 최신순으로 모아 20개씩 받는다 (요구사항 BLOG-01·02, 12/7).
// 경로는 가안이다: GET /api/public/tech-blogs/articles?cursor= (API 명세서 초안은 회사별 파일이라 다르다)
export async function getTechBlogArticles(
  cursor?: string,
): Promise<CursorResponse<TechBlogArticle>> {
  return getSampleTechBlogPage(cursor)
}
