import { useCallback } from 'react'
import { getPosts } from '../../api/community'
import { useCursorList } from './useCursorList'

// 자유게시판 글 목록을 받는다. 검색어(keyword)가 바뀌거나 새로고침(reloadCount 증가)하면 첫 페이지부터 다시 받는다.
// 차단한 회원의 글이 빠지므로 로그인한 회원(memberId)이 바뀌어도 다시 받는다
export function usePosts(
  keyword: string,
  reloadCount: number,
  memberId: number | undefined,
) {
  // [React] useCallback: 검색어가 그대로면 같은 함수를 계속 쓴다. 매번 새 함수를 주면 목록을 끝없이 다시 받는다
  const loadPage = useCallback(
    (cursor?: string) => getPosts(keyword, cursor),
    [keyword],
  )
  return useCursorList(loadPage, `${reloadCount}/${memberId}`)
}
