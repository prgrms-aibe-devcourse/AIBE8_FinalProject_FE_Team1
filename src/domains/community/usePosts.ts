import { useEffect, useState } from 'react'
import { toErrorMessage } from '../../api/client'
import { getPosts, type PostSummary } from '../../api/community'

type PostsState = {
  // 이 목록을 받을 때 쓴 검색어
  keyword: string
  // 글 목록. 처음 받기 전에는 undefined
  posts: PostSummary[] | undefined
  // 다음 페이지를 어디부터 읽을지. 더 없으면 undefined
  nextCursor: string | undefined
  errorMessage: string | undefined
  // 목록을 받은 시각. '12m ago'를 계산하는 기준이다
  receivedAt: Date | undefined
}

// 자유게시판 글 목록을 받는다. 검색어(keyword)가 바뀌거나 새로고침(reloadCount 증가)하면 첫 페이지부터 다시 받는다.
// 차단한 회원의 글이 빠지므로 로그인한 회원(memberId)이 바뀌어도 다시 받는다
export function usePosts(
  keyword: string,
  reloadCount: number,
  memberId: number | undefined,
) {
  const [state, setState] = useState<PostsState>({
    keyword,
    posts: undefined,
    nextCursor: undefined,
    errorMessage: undefined,
    receivedAt: undefined,
  })
  // 다음 페이지를 받는 중이면 true. 버튼을 두 번 눌러 같은 글이 두 번 붙는 것을 막는다
  const [isLoadingMore, setIsLoadingMore] = useState(false)

  // [React] useEffect + [keyword, reloadCount, memberId]: 셋 중 하나가 바뀔 때마다 첫 페이지를 받는다.
  // 늦게 온 앞 검색어의 응답이 지금 목록을 덮지 않게 isCurrent로 막는다
  useEffect(() => {
    let isCurrent = true
    getPosts(keyword)
      .then((page) => {
        if (isCurrent) {
          setState({
            keyword,
            posts: page.items,
            nextCursor: toNextCursor(page),
            errorMessage: undefined,
            receivedAt: new Date(),
          })
        }
      })
      .catch((error: unknown) => {
        if (isCurrent) {
          setState({
            keyword,
            posts: [],
            nextCursor: undefined,
            errorMessage: toErrorMessage(error),
            receivedAt: undefined,
          })
        }
      })
    return () => {
      isCurrent = false
    }
  }, [keyword, reloadCount, memberId])

  // 다음 20개를 받아 목록 뒤에 붙인다. 실패하면 받은 글은 두고 안내 문장만 보여 준다
  const loadMore = async () => {
    const { keyword: requestKeyword, nextCursor } = state
    if (nextCursor === undefined || isLoadingMore) {
      return
    }
    // 기다리는 동안 검색어를 바꿨으면 지금 목록에 이 응답을 붙이지 않는다
    const isSameList = (current: PostsState) =>
      current.keyword === requestKeyword && current.nextCursor === nextCursor
    setIsLoadingMore(true)
    try {
      const page = await getPosts(requestKeyword, nextCursor)
      const receivedAt = new Date()
      setState((current) =>
        isSameList(current)
          ? {
              ...current,
              posts: [...(current.posts ?? []), ...page.items],
              nextCursor: toNextCursor(page),
              errorMessage: undefined,
              receivedAt,
            }
          : current,
      )
    } catch (error) {
      setState((current) =>
        isSameList(current)
          ? { ...current, errorMessage: toErrorMessage(error) }
          : current,
      )
    } finally {
      setIsLoadingMore(false)
    }
  }

  return {
    posts: state.posts,
    hasNext: state.nextCursor !== undefined,
    errorMessage: state.errorMessage,
    receivedAt: state.receivedAt,
    isLoadingMore,
    loadMore,
  }
}

function toNextCursor(page: {
  nextCursor: string | null
  hasNext: boolean
}): string | undefined {
  return page.hasNext ? (page.nextCursor ?? undefined) : undefined
}
