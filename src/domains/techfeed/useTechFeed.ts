import { useEffect, useRef, useState } from 'react'
import type { CursorResponse } from '../../api/cursorResponse'
import {
  getGeekNewsArticles,
  getHackerNewsLatest,
  getHackerNewsTop,
  type GeekNewsArticle,
  type HackerNewsItems,
} from '../../api/techFeed'
import type { GeekNews } from './techFeedFiles'

const EMPTY_GEEKNEWS: GeekNews = { articles: [], nextCursor: undefined }
const EMPTY_HACKER_NEWS: HackerNewsItems = { top: [], latest: [] }

// 화면이 열릴 때 GeekNews 첫 20개와 Hacker News 두 블록을 받아 온다.
// GeekNews 파일을 끝까지 스크롤하면 loadMoreGeekNews로 다음 20개를 이어 붙인다 (요구사항 FEED-02).
// HN은 개수가 정해져 있어(인기글 30 · 최신글 50) 더 불러오지 않는다
export function useTechFeed() {
  // [React] useState: 불러온 글. 바뀌면 에디터가 다시 그려진다
  const [geekNews, setGeekNews] = useState<GeekNews>(EMPTY_GEEKNEWS)
  const [hackerNews, setHackerNews] =
    useState<HackerNewsItems>(EMPTY_HACKER_NEWS)
  const [hasLoadError, setHasLoadError] = useState(false)
  // 다시 받은 횟수. 바뀌면 아래 useEffect가 첫 페이지부터 다시 받는다 (탐색기 새로고침)
  const [reloadCount, setReloadCount] = useState(0)
  // [React] useRef: 지금 불러오는 중인지. 화면에 보일 값이 아니라서 state 대신 ref에 둔다.
  // 스크롤 끝 이벤트가 여러 번 와도 같은 페이지를 두 번 요청하지 않게 막는다
  const isLoadingRef = useRef(false)

  // [React] useEffect + [reloadCount]: 화면이 처음 그려진 뒤와 새로고침할 때마다 실행된다
  useEffect(() => {
    // 받아 오기 전에 화면이 사라졌으면 결과를 버린다
    let isCancelled = false

    const loadFirstPages = async () => {
      try {
        // 세 요청은 서로 기다릴 필요가 없어 같이 보낸다
        const [geekNewsPage, hackerNewsTop, hackerNewsLatest] =
          await Promise.all([
            getGeekNewsArticles(),
            getHackerNewsTop(),
            getHackerNewsLatest(),
          ])
        if (!isCancelled) {
          setHasLoadError(false)
          setGeekNews(appendPage(EMPTY_GEEKNEWS, geekNewsPage))
          setHackerNews({ top: hackerNewsTop, latest: hackerNewsLatest })
        }
      } catch {
        if (!isCancelled) {
          setHasLoadError(true)
        }
      }
    }

    void loadFirstPages()
    return () => {
      isCancelled = true
    }
  }, [reloadCount])

  const reload = () => setReloadCount((count) => count + 1)

  // GeekNews 다음 20개를 불러와 이어 붙인다. 더 없거나 이미 불러오는 중이면 아무것도 안 한다
  const loadMoreGeekNews = async () => {
    const cursor = geekNews.nextCursor
    if (cursor === undefined || isLoadingRef.current) {
      return
    }

    isLoadingRef.current = true
    try {
      const page = await getGeekNewsArticles(cursor)
      // [React] setState(이전 값 => 새 값): 기다리는 동안 바뀌었을 수 있는 지금 값(previous) 뒤에 붙인다
      setGeekNews((previous) => appendPage(previous, page))
    } catch {
      setHasLoadError(true)
    } finally {
      isLoadingRef.current = false
    }
  }

  // GeekNews 남은 글을 끝까지 불러오고, 다 불러온 글을 돌려준다 (터미널 cat이 찍기 전에 쓴다)
  const loadAllGeekNews = async (): Promise<GeekNews> => {
    let loaded = geekNews
    while (loaded.nextCursor !== undefined) {
      loaded = appendPage(loaded, await getGeekNewsArticles(loaded.nextCursor))
    }
    const loadedGeekNews = loaded
    setGeekNews(loadedGeekNews)
    return loadedGeekNews
  }

  return {
    geekNews,
    hackerNews,
    hasLoadError,
    reload,
    loadMoreGeekNews,
    loadAllGeekNews,
  }
}

// 받은 페이지를 글 목록 뒤에 붙이고 다음 커서를 정한다
function appendPage(
  geekNews: GeekNews,
  page: CursorResponse<GeekNewsArticle>,
): GeekNews {
  return {
    articles: [...geekNews.articles, ...page.items],
    nextCursor:
      page.hasNext && page.nextCursor !== null ? page.nextCursor : undefined,
  }
}
