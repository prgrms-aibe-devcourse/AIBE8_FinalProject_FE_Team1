import { useEffect, useRef, useState } from 'react'
import type { CursorResponse } from '../../api/cursorResponse'
import { getSubscribedNews, type NewsArticle } from '../../api/news'
import type { SubscribedNews } from './subscribedNewsFile'

const SIGNED_OUT: SubscribedNews = { status: 'signedOut' }
const EMPTY_LOADED: SubscribedNews = {
  status: 'loaded',
  articles: [],
  nextCursor: undefined,
}

// 구독한 키워드가 붙은 기사를 받아 온다 (KEYWORD-05, BE #252).
// 로그인했을 때만 첫 20개를 받고, 비로그인이면 API를 부르지 않는다 (서버가 401을 준다).
// 파일을 끝까지 스크롤하면 loadMore로 다음 20개를 이어 붙인다.
// isSignedIn: Workbench가 로그인 상태(useAuth)에서 넘겨준다. 로그인, 로그아웃할 때마다 다시 불러온다
export function useSubscribedNews(isSignedIn: boolean) {
  // [React] useState: 불러온 기사. 바뀌면 에디터가 다시 그려진다
  const [subscribedNews, setSubscribedNews] =
    useState<SubscribedNews>(SIGNED_OUT)
  const [hasLoadError, setHasLoadError] = useState(false)
  // [React] useRef: 지금 불러오는 중인지. 화면에 보일 값이 아니라서 state 대신 ref에 둔다.
  // 스크롤 끝 이벤트가 여러 번 와도 같은 페이지를 두 번 요청하지 않게 막는다
  const isLoadingRef = useRef(false)
  // [React] useState: 마지막으로 본 로그인 여부. 그릴 때 지금 값과 비교해 로그인 상태가 바뀐 순간을 알아낸다
  const [previousIsSignedIn, setPreviousIsSignedIn] = useState(isSignedIn)

  // 로그인 상태가 바뀌면(로그인, 로그아웃) 들고 있던 기사를 버리고 signedOut으로 되돌린다.
  // 로그아웃하면 안내 주석으로 바뀌고, 다시 로그인하면 앞 계정의 기사가 남지 않고 첫 페이지부터 새로 받는다.
  // [React] 그리는 중에 setState를 부르면 React가 바뀐 값으로 곧바로 다시 그린다.
  // props가 바뀔 때 state를 맞추는 방법으로, effect에서 setState를 부르는 것보다 한 번 덜 그린다
  if (previousIsSignedIn !== isSignedIn) {
    setPreviousIsSignedIn(isSignedIn)
    setSubscribedNews(SIGNED_OUT)
  }

  // [React] useEffect + [isSignedIn]: 처음 그려진 뒤, 그리고 isSignedIn이 바뀔 때마다(로그인, 로그아웃) 다시 실행된다
  useEffect(() => {
    // 비로그인이면 API를 부르지 않는다 (기사는 위에서 이미 signedOut으로 되돌렸다)
    if (!isSignedIn) {
      return
    }

    // 첫 페이지를 기다리는 사이에 로그아웃했으면(또는 화면이 사라졌으면) 결과를 버린다
    let isCancelled = false

    const loadFirstPage = async () => {
      try {
        const page = await getSubscribedNews()
        if (!isCancelled) {
          setSubscribedNews(appendPage(EMPTY_LOADED, page))
        }
      } catch {
        if (!isCancelled) {
          setHasLoadError(true)
        }
      }
    }

    void loadFirstPage()
    // [React] return 함수: isSignedIn이 바뀌어 effect가 다시 실행되기 직전(또는 화면이 사라질 때) 실행된다
    return () => {
      isCancelled = true
    }
  }, [isSignedIn])

  // 다음 20개를 불러와 이어 붙인다. 비로그인이거나, 더 없거나, 이미 불러오는 중이면 아무것도 안 한다
  const loadMore = async () => {
    if (
      subscribedNews.status === 'signedOut' ||
      subscribedNews.nextCursor === undefined ||
      isLoadingRef.current
    ) {
      return
    }

    isLoadingRef.current = true
    try {
      const page = await getSubscribedNews(subscribedNews.nextCursor)
      // [React] setState(이전 값 => 새 값): 기다리는 동안 바뀌었을 수 있는 지금 값(previous) 뒤에 붙인다.
      // 그사이 로그아웃했으면 previous가 signedOut이라 appendPage가 붙이지 않는다
      setSubscribedNews((previous) => appendPage(previous, page))
    } catch {
      setHasLoadError(true)
    } finally {
      isLoadingRef.current = false
    }
  }

  // 첫 페이지부터 다시 불러온다. 키워드 파일에서 구독, 해제한 뒤에 불러 구독 결과가 바로 보이게 한다 (#177).
  // 비로그인이면 아무것도 안 한다
  const reload = async () => {
    if (!isSignedIn) {
      return
    }
    try {
      const page = await getSubscribedNews()
      // [React] setState(이전 값 => 새 값): 기다리는 사이 로그아웃했으면 previous가 signedOut이라 그대로 둔다
      setSubscribedNews((previous) =>
        previous.status === 'signedOut'
          ? previous
          : appendPage(EMPTY_LOADED, page),
      )
    } catch {
      setHasLoadError(true)
    }
  }

  // 남은 기사를 끝까지 불러오고, 다 불러온 기사를 돌려준다 (터미널 cat이 찍기 전에 쓴다)
  const loadAll = async (): Promise<SubscribedNews> => {
    let loaded = subscribedNews
    while (loaded.status === 'loaded' && loaded.nextCursor !== undefined) {
      loaded = appendPage(loaded, await getSubscribedNews(loaded.nextCursor))
    }
    const loadedSubscribedNews = loaded
    // 다 불러오는 사이 로그아웃했으면 지금 값(signedOut)을 그대로 둔다
    setSubscribedNews((previous) =>
      previous.status === 'signedOut' ? previous : loadedSubscribedNews,
    )
    return loadedSubscribedNews
  }

  return {
    subscribedNews,
    hasLoadError,
    loadMore,
    loadAll,
    reload,
  }
}

// 받은 페이지를 기사 목록 뒤에 붙이고 다음 커서를 정한다.
// 비로그인 상태에는 붙이지 않는다: 기다리는 사이 로그아웃했으면 받은 페이지를 버린다
function appendPage(
  subscribedNews: SubscribedNews,
  page: CursorResponse<NewsArticle>,
): SubscribedNews {
  if (subscribedNews.status === 'signedOut') {
    return subscribedNews
  }
  return {
    status: 'loaded',
    articles: [...subscribedNews.articles, ...page.items],
    nextCursor:
      page.hasNext && page.nextCursor !== null ? page.nextCursor : undefined,
  }
}
