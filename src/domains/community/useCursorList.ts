import { useEffect, useState } from 'react'
import { toErrorMessage } from '../../api/client'
import type { CursorResponse } from '../../api/cursorResponse'

// 한 페이지를 받는 함수. cursor가 없으면 첫 페이지
type LoadPage<T> = (cursor?: string) => Promise<CursorResponse<T>>

type CursorListState<T> = {
  // 이 목록을 받을 때 쓴 함수
  loadPage: LoadPage<T>
  // 받은 것들. 처음 받기 전에는 undefined
  items: T[] | undefined
  // 다음 페이지를 어디부터 읽을지. 더 없으면 undefined
  nextCursor: string | undefined
  errorMessage: string | undefined
  // 목록을 받은 시각. '12m ago'를 계산하는 기준이다
  receivedAt: Date | undefined
}

// 여러 페이지로 나뉜 목록을 받는다. 글 목록(usePosts)과 댓글(useComments)이 같이 쓴다.
// loadPage나 reloadKey가 바뀌면 첫 페이지부터 다시 받는다. loadPage는 useCallback으로 감싸서 넘긴다
export function useCursorList<T>(loadPage: LoadPage<T>, reloadKey: string) {
  const [state, setState] = useState<CursorListState<T>>({
    loadPage,
    items: undefined,
    nextCursor: undefined,
    errorMessage: undefined,
    receivedAt: undefined,
  })
  // 다음 페이지를 받는 중이면 true. 버튼을 두 번 눌러 같은 것이 두 번 붙는 것을 막는다
  const [isLoadingMore, setIsLoadingMore] = useState(false)

  // [React] useEffect + [loadPage, reloadKey]: 둘 중 하나가 바뀔 때마다 첫 페이지를 받는다.
  // 늦게 온 앞 요청의 응답이 지금 목록을 덮지 않게 isCurrent로 막는다
  useEffect(() => {
    let isCurrent = true
    loadPage()
      .then((page) => {
        if (isCurrent) {
          setState({
            loadPage,
            items: page.items,
            nextCursor: toNextCursor(page),
            errorMessage: undefined,
            receivedAt: new Date(),
          })
        }
      })
      .catch((error: unknown) => {
        if (isCurrent) {
          setState({
            loadPage,
            items: [],
            nextCursor: undefined,
            errorMessage: toErrorMessage(error),
            receivedAt: undefined,
          })
        }
      })
    return () => {
      isCurrent = false
    }
  }, [loadPage, reloadKey])

  // 다음 페이지를 받아 뒤에 붙인다. 실패하면 받은 것은 두고 안내 문장만 보여 준다
  const loadMore = async () => {
    const { loadPage: requestLoadPage, nextCursor } = state
    if (nextCursor === undefined || isLoadingMore) {
      return
    }
    // 기다리는 동안 목록이 바뀌었으면(다른 검색어) 이 응답을 붙이지 않는다
    const isSameList = (current: CursorListState<T>) =>
      current.loadPage === requestLoadPage && current.nextCursor === nextCursor
    setIsLoadingMore(true)
    try {
      const page = await requestLoadPage(nextCursor)
      const receivedAt = new Date()
      setState((current) =>
        isSameList(current)
          ? {
              ...current,
              items: [...(current.items ?? []), ...page.items],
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

  // 서버에 다시 묻지 않고 받은 목록만 고친다 (댓글을 고치거나 지웠을 때)
  const changeItems = (change: (items: T[]) => T[]) =>
    setState((current) => ({
      ...current,
      items: current.items && change(current.items),
    }))

  return {
    items: state.items,
    hasNext: state.nextCursor !== undefined,
    errorMessage: state.errorMessage,
    receivedAt: state.receivedAt,
    isLoadingMore,
    loadMore,
    changeItems,
  }
}

function toNextCursor(page: CursorResponse<unknown>): string | undefined {
  return page.hasNext ? (page.nextCursor ?? undefined) : undefined
}
