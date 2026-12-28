import { apiClient } from './client'
import type { CursorResponse } from './cursorResponse'

// 자유게시판 API (BE #378, #379, #380). 조회는 로그인 없이 부를 수 있다

// 글쓴이 (BE AuthorResponse). 탈퇴한 회원이면 memberId가 null이고 nickname은 '탈퇴한 사용자'다
export type PostAuthor = {
  memberId: number | null
  nickname: string
}

// 글 목록의 한 줄 (BE PostSummaryResponse)
export type PostSummary = {
  postId: number
  title: string
  author: PostAuthor
  viewCount: number
  commentCount: number
  likeCount: number
  // 한국 시각 (예: 2026-12-28T22:08:29). 시간대 표시가 없다
  createdAt: string
}

// 글 상세 (BE PostResponse)
export type Post = PostSummary & {
  content: string
  // 출처 링크. 서버가 http(s) 주소만 받는다. 없으면 null
  sourceUrl: string | null
  // 내가 좋아요를 눌렀는지, 내가 쓴 글인지. 로그인하지 않았으면 false
  isLiked: boolean
  isMine: boolean
  updatedAt: string
}

// GET /api/public/posts?keyword=&cursor=
// 최신 글부터 20개. keyword가 빈 문자열이면 전체 글, cursor가 없으면 첫 페이지
export async function getPosts(
  keyword: string,
  cursor?: string,
): Promise<CursorResponse<PostSummary>> {
  const { data } = await apiClient.get<CursorResponse<PostSummary>>(
    '/api/public/posts',
    { params: { keyword, cursor } },
  )
  return data
}

// GET /api/public/posts/{postId}. 부를 때마다 조회수가 1 늘어난다
export async function getPost(postId: number): Promise<Post> {
  const { data } = await apiClient.get<Post>(`/api/public/posts/${postId}`)
  return data
}
