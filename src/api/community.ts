import { apiClient } from './client'
import type { CursorResponse } from './cursorResponse'

// 자유게시판 API (BE #378, #379, #380). 조회는 로그인 없이 부를 수 있고, 나머지는 로그인해야 한다 (비로그인이면 401)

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
  // 게시판 맨 위에 고정한 공지인지
  isNotice: boolean
  // 한국 시각 (예: 2026-12-28T22:08:29). 시간대 표시가 없다
  createdAt: string
}

// 글에 붙은 사진 (BE PostImageResponse). url은 1시간만 열리고, 글을 다시 받으면 새 url이 온다
export type PostImage = {
  imageId: number
  url: string
}

// 글 상세 (BE PostResponse)
export type Post = PostSummary & {
  content: string
  // 출처 링크. 서버가 http(s) 주소만 받는다. 없으면 null
  sourceUrl: string | null
  // 내가 좋아요를 눌렀는지, 내가 쓴 글인지. 로그인하지 않았으면 false
  isLiked: boolean
  isMine: boolean
  // 붙은 사진. 보일 순서대로 5장까지
  images: PostImage[]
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

// GET /api/public/posts/notices. 고정한 공지. 하나뿐이고, 없으면 빈 배열이다
export async function getNotices(): Promise<PostSummary[]> {
  const { data } = await apiClient.get<PostSummary[]>(
    '/api/public/posts/notices',
  )
  return data
}

// GET /api/public/posts/{postId}. 부를 때마다 조회수가 1 늘어난다
export async function getPost(postId: number): Promise<Post> {
  const { data } = await apiClient.get<Post>(`/api/public/posts/${postId}`)
  return data
}

// 글을 쓰거나 고칠 때 보내는 값 (BE PostRequest).
// 제목 100자, 내용 5000자, 출처 링크 500자까지. 넘으면 400과 함께 칸별 이유(errors)가 온다.
// 제목이나 내용에 욕설이 있으면 400 PROFANITY_EXCEPTION
export type PostRequest = {
  title: string
  content: string
  // http(s) 주소. 없으면 null (빈 문자열은 서버가 받지 않는다)
  sourceUrl: string | null
  // 붙일 사진 번호를 보일 순서대로 5개까지. 뺀 사진은 글에서 지워진다
  imageIds: number[]
}

// POST /api/posts/images. JPG·PNG 한 장을 올린다. 하루 안에 글에 붙이지 않으면 서버가 지운다.
// 음란 사진이면 400, 하루 30장을 넘으면 429, 서버가 검사하지 못하면 503
export async function uploadPostImage(image: Blob): Promise<PostImage> {
  const form = new FormData()
  form.append('file', image, 'image.jpg')
  const { data } = await apiClient.post<PostImage>('/api/posts/images', form)
  return data
}

// POST /api/posts. 새로 만든 글을 돌려준다
export async function createPost(request: PostRequest): Promise<Post> {
  const { data } = await apiClient.post<Post>('/api/posts', request)
  return data
}

// PATCH /api/posts/{postId}. 내가 쓴 글만 고칠 수 있다 (남의 글이면 403)
export async function updatePost(
  postId: number,
  request: PostRequest,
): Promise<Post> {
  const { data } = await apiClient.patch<Post>(`/api/posts/${postId}`, request)
  return data
}

// DELETE /api/posts/{postId}. 내가 쓴 글만 지울 수 있다. 댓글과 좋아요도 함께 사라진다
export async function deletePost(postId: number): Promise<void> {
  await apiClient.delete(`/api/posts/${postId}`)
}

// 댓글 하나 (BE CommentResponse)
export type Comment = {
  commentId: number
  content: string
  author: PostAuthor
  // 내가 쓴 댓글인지. 로그인하지 않았으면 false
  isMine: boolean
  createdAt: string
  updatedAt: string
}

// GET /api/public/posts/{postId}/comments?cursor=. 오래된 댓글부터 20개
export async function getComments(
  postId: number,
  cursor?: string,
): Promise<CursorResponse<Comment>> {
  const { data } = await apiClient.get<CursorResponse<Comment>>(
    `/api/public/posts/${postId}/comments`,
    { params: { cursor } },
  )
  return data
}

// POST /api/posts/{postId}/comments. 500자까지, 욕설이 있으면 400 PROFANITY_EXCEPTION
export async function createComment(
  postId: number,
  content: string,
): Promise<Comment> {
  const { data } = await apiClient.post<Comment>(
    `/api/posts/${postId}/comments`,
    { content },
  )
  return data
}

// 아래 네 함수는 관리자만 부를 수 있다 (다른 회원이면 403)

// PUT /api/admin/posts/{postId}/notice. 앞서 고정한 공지는 일반 글이 된다
export async function pinPost(postId: number): Promise<void> {
  await apiClient.put(`/api/admin/posts/${postId}/notice`)
}

// DELETE /api/admin/posts/{postId}/notice
export async function unpinPost(postId: number): Promise<void> {
  await apiClient.delete(`/api/admin/posts/${postId}/notice`)
}

// DELETE /api/admin/posts/{postId}. 누가 쓴 글이든 지운다
export async function deletePostByAdmin(postId: number): Promise<void> {
  await apiClient.delete(`/api/admin/posts/${postId}`)
}

// DELETE /api/admin/comments/{commentId}. 누가 쓴 댓글이든 지운다
export async function deleteCommentByAdmin(commentId: number): Promise<void> {
  await apiClient.delete(`/api/admin/comments/${commentId}`)
}

// PATCH /api/comments/{commentId}. 내가 쓴 댓글만 고칠 수 있다
export async function updateComment(
  commentId: number,
  content: string,
): Promise<Comment> {
  const { data } = await apiClient.patch<Comment>(
    `/api/comments/${commentId}`,
    { content },
  )
  return data
}

// DELETE /api/comments/{commentId}. 내가 쓴 댓글만 지울 수 있다
export async function deleteComment(commentId: number): Promise<void> {
  await apiClient.delete(`/api/comments/${commentId}`)
}

// 좋아요를 누르거나 취소한 뒤의 상태 (BE PostLikeResponse)
export type PostLike = {
  likeCount: number
  isLiked: boolean
}

// POST /api/posts/{postId}/likes. 이미 눌렀어도 실패하지 않는다
export async function createLike(postId: number): Promise<PostLike> {
  const { data } = await apiClient.post<PostLike>(`/api/posts/${postId}/likes`)
  return data
}

// DELETE /api/posts/{postId}/likes. 누르지 않았어도 실패하지 않는다
export async function deleteLike(postId: number): Promise<PostLike> {
  const { data } = await apiClient.delete<PostLike>(
    `/api/posts/${postId}/likes`,
  )
  return data
}
