import { useEffect, useRef, useState } from 'react'
import {
  getTechFeedKeywordArticles,
  type TechFeedSubscribedArticle,
} from '../../api/techFeed'

// 변수 이름에 마우스를 올리면 뜨는 창에 보일 한 키워드의 글 전체.
// 창이 열리면 첫 20개를 받고, 창 안을 끝까지 스크롤하면 loadMore로 다음 20개를 이어 붙인다.
// keywordId가 undefined면(창이 닫혀 있으면) 아무것도 받지 않는다
export function useKeywordArticles(keywordId: number | undefined) {
  // [React] useState: 지금까지 받은 글과 다음 페이지 커서. 바뀌면 창 안 목록이 다시 그려진다
  const [articles, setArticles] = useState<TechFeedSubscribedArticle[]>([])
  const [nextCursor, setNextCursor] = useState<string | undefined>(undefined)
  const [hasLoadError, setHasLoadError] = useState(false)
  // [React] useRef: 지금 다음 페이지를 받는 중인지. 스크롤 끝 이벤트가 여러 번 와도 한 번만 요청한다
  const isLoadingRef = useRef(false)
  // [React] useState: 마지막으로 본 keywordId. 그릴 때 지금 값과 비교해 다른 키워드로 바뀐 순간 목록을 비운다
  const [previousKeywordId, setPreviousKeywordId] = useState(keywordId)
  if (previousKeywordId !== keywordId) {
    setPreviousKeywordId(keywordId)
    setArticles([])
    setNextCursor(undefined)
    setHasLoadError(false)
  }

  // [React] useEffect + [keywordId]: 창이 열리거나 다른 키워드로 바뀔 때마다 첫 20개를 받는다
  useEffect(() => {
    if (keywordId === undefined) {
      return
    }
    // 받기 전에 창이 닫히거나 다른 키워드로 바뀌면 결과를 버린다
    let isCancelled = false
    const loadFirst = async () => {
      try {
        const page = await getTechFeedKeywordArticles(keywordId)
        if (!isCancelled) {
          setArticles(page.items)
          setNextCursor(toNextCursor(page.hasNext, page.nextCursor))
        }
      } catch {
        if (!isCancelled) {
          setHasLoadError(true)
        }
      }
    }
    void loadFirst()
    return () => {
      isCancelled = true
    }
  }, [keywordId])

  // 다음 20개를 이어 붙인다. 더 없거나 이미 받는 중이면 아무것도 안 한다
  const loadMore = async () => {
    if (
      keywordId === undefined ||
      nextCursor === undefined ||
      isLoadingRef.current
    ) {
      return
    }
    isLoadingRef.current = true
    try {
      const page = await getTechFeedKeywordArticles(keywordId, nextCursor)
      // [React] setState(이전 값 => 새 값): 기다리는 동안 바뀌었을 수 있는 지금 목록 뒤에 붙인다
      setArticles((previous) => [...previous, ...page.items])
      setNextCursor(toNextCursor(page.hasNext, page.nextCursor))
    } catch {
      setHasLoadError(true)
    } finally {
      isLoadingRef.current = false
    }
  }

  return { articles, hasMore: nextCursor !== undefined, hasLoadError, loadMore }
}

function toNextCursor(
  hasNext: boolean,
  nextCursor: string | null,
): string | undefined {
  return hasNext && nextCursor !== null ? nextCursor : undefined
}
