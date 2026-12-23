import { useEffect, useState } from 'react'
import { getSubscribedNewsBlocks } from '../../api/news'
import type { SubscribedNews } from './subscribedNewsFile'

const SIGNED_OUT: SubscribedNews = { status: 'signedOut' }

// 구독한 키워드마다 최신 기사 5개와 전체 수를 받아 온다 (KEYWORD-05, BE #296).
// 로그인했을 때만 받고, 비로그인이면 API를 부르지 않는다 (서버가 401을 준다).
// 키워드마다 나머지 기사는 변수 이름에 마우스를 올리면 뜨는 창(useKeywordArticles)이 따로 받는다.
// isSignedIn: Workbench가 로그인 상태(useAuth)에서 넘겨준다. 로그인, 로그아웃할 때마다 다시 불러온다
export function useSubscribedNews(isSignedIn: boolean) {
  // [React] useState: 받아 온 키워드 블록. 바뀌면 구독한 기사 파일이 다시 그려진다
  const [subscribedNews, setSubscribedNews] =
    useState<SubscribedNews>(SIGNED_OUT)
  const [hasLoadError, setHasLoadError] = useState(false)
  // [React] useState: 마지막으로 본 로그인 여부. 그릴 때 지금 값과 비교해 로그인 상태가 바뀐 순간을 알아낸다
  const [previousIsSignedIn, setPreviousIsSignedIn] = useState(isSignedIn)

  // 로그인 상태가 바뀌면(로그인, 로그아웃) 들고 있던 블록을 버리고 signedOut으로 되돌린다.
  // 로그아웃하면 안내 주석으로 바뀌고, 다시 로그인하면 앞 계정의 기사가 남지 않고 새로 받는다.
  // [React] 그리는 중에 setState를 부르면 React가 바뀐 값으로 곧바로 다시 그린다.
  // props가 바뀔 때 state를 맞추는 방법으로, effect에서 setState를 부르는 것보다 한 번 덜 그린다
  if (previousIsSignedIn !== isSignedIn) {
    setPreviousIsSignedIn(isSignedIn)
    setSubscribedNews(SIGNED_OUT)
  }

  // [React] useEffect + [isSignedIn]: 처음 그려진 뒤, 그리고 isSignedIn이 바뀔 때마다(로그인, 로그아웃) 다시 실행된다
  useEffect(() => {
    // 비로그인이면 API를 부르지 않는다 (블록은 위에서 이미 signedOut으로 되돌렸다)
    if (!isSignedIn) {
      return
    }

    // 블록을 기다리는 사이에 로그아웃했으면(또는 화면이 사라졌으면) 결과를 버린다
    let isCancelled = false

    const loadBlocks = async () => {
      try {
        const blocks = await getSubscribedNewsBlocks()
        if (!isCancelled) {
          setSubscribedNews({ status: 'loaded', blocks })
        }
      } catch {
        if (!isCancelled) {
          setHasLoadError(true)
        }
      }
    }

    void loadBlocks()
    // [React] return 함수: isSignedIn이 바뀌어 effect가 다시 실행되기 직전(또는 화면이 사라질 때) 실행된다
    return () => {
      isCancelled = true
    }
  }, [isSignedIn])

  // 블록을 다시 받는다. 키워드 파일에서 구독, 해제한 뒤에 불러 구독 결과가 바로 보이게 한다 (#177).
  // 비로그인이면 아무것도 안 한다
  const reload = async () => {
    if (!isSignedIn) {
      return
    }
    try {
      const blocks = await getSubscribedNewsBlocks()
      // [React] setState(이전 값 => 새 값): 기다리는 사이 로그아웃했으면 previous가 signedOut이라 그대로 둔다
      setSubscribedNews((previous) =>
        previous.status === 'signedOut'
          ? previous
          : { status: 'loaded', blocks },
      )
    } catch {
      setHasLoadError(true)
    }
  }

  return {
    subscribedNews,
    hasLoadError,
    reload,
  }
}
