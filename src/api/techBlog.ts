import { apiClient } from './client'
import type { CursorResponse } from './cursorResponse'
import type { NewsArticle } from './news'

// 기술 블로그 글 하나. 뉴스 기사와 같은 모양(NewsResponse)을 쓴다 (API 명세서 기술 블로그 「정해야 할 것 2」)
// - content: 요약, link: 원문 주소, source: 회사 이름
export type TechBlogArticle = NewsArticle

// 회사 파일 하나 (API 명세서 BLOG-01 응답의 한 줄)
export type TechBlogCompanyResponse = {
  // 서버의 출처 id. 회사 글 목록을 부를 때 주소에 넣는다
  sourceId: number
  // 화면에 보이는 회사 이름 (예: 토스)
  name: string
  // 탐색기에 보이는 파일 이름 (예: toss (확장자 없음, 폴더 구조 테마가 확장자와 대소문자를 붙인다))
  fileName: string
}

// GET /api/public/tech-blogs (BLOG-01, BE #236). 로그인 없이 부를 수 있다.
// 사용 여부가 켜진 회사만 출처 id 순서로 받는다
export async function getTechBlogCompanies(): Promise<
  TechBlogCompanyResponse[]
> {
  const response = await apiClient.get<TechBlogCompanyResponse[]>(
    '/api/public/tech-blogs',
  )
  return response.data
}

// GET /api/public/tech-blogs/{sourceId}/articles?cursor= (BLOG-02, BE #237). 로그인 없이 부를 수 있고, 한 번에 20개
// cursor: 첫 페이지는 비우고, 다음 페이지는 앞 응답의 nextCursor를 그대로 넣는다.
// cursor가 undefined면 axios가 파라미터를 빼고 보낸다
export async function getTechBlogArticles(
  sourceId: number,
  cursor?: string,
): Promise<CursorResponse<TechBlogArticle>> {
  const response = await apiClient.get<CursorResponse<TechBlogArticle>>(
    `/api/public/tech-blogs/${sourceId}/articles`,
    { params: { cursor } },
  )
  return response.data
}
