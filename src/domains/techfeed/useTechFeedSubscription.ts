import { useEffect, useRef, useState } from 'react'
import {
  createTechFeedSubscription,
  deleteTechFeedSubscription,
  getMyTechFeedSubscriptions,
  getTechFeedKeywordGroups,
  getTechFeedSubscribedBlocks,
  type TechFeedSubscribedBlock,
} from '../../api/techFeed'
import {
  useKeywordSubscription,
  type KeywordSubscriptionApi,
  type KeywordSubscriptionOptions,
} from '../../shared/useKeywordSubscription'

const TECH_FEED_SUBSCRIPTION_API: KeywordSubscriptionApi = {
  getKeywordGroups: getTechFeedKeywordGroups,
  getMySubscriptions: getMyTechFeedSubscriptions,
  createSubscription: createTechFeedSubscription,
  deleteSubscription: deleteTechFeedSubscription,
}

// 테크 피드 키워드 구독 (techfeed/subscription 폴더). 뉴스 키워드 구독(useKeywordFile)과 따로 센다 (POL-FEED-19 · 23)
// 키워드 파일과 점은 뉴스와 같은 훅(useKeywordSubscription)이 맡고, 여기서는 구독한 글 파일의 재료만 더한다.
// - subscribedBlocks: 구독한 키워드마다 최신 글 5개와 전체 글 수. 구독한 글 파일에 키워드마다 배열 하나로 보인다.
//   나머지 글은 변수 이름에 마우스를 올리면 뜨는 창(useKeywordArticles)이 따로 받는다
export function useTechFeedSubscription(
  options: Omit<KeywordSubscriptionOptions, 'onSubscriptionChanged'>,
) {
  const { isSignedIn } = options
  // [React] useState: 받아 온 블록. 바뀌면 구독한 글 파일이 다시 그려진다
  const [subscribedBlocks, setSubscribedBlocks] = useState<
    TechFeedSubscribedBlock[]
  >([])
  const [hasBlocksLoadError, setHasBlocksLoadError] = useState(false)
  // [React] useRef: 지금 로그인했는지. 블록을 기다린 뒤 "그사이 로그아웃했는지" 보려고 늘 최신 값을 둔다
  const isSignedInRef = useRef(isSignedIn)
  // [React] useEffect(의존성 배열 없음): 그릴 때마다 실행돼 ref를 지금 로그인 상태로 맞춘다
  useEffect(() => {
    isSignedInRef.current = isSignedIn
  })
  // [React] useState: 마지막으로 본 로그인 여부. 로그인 상태가 바뀐 순간 앞 계정의 글을 지운다
  const [previousIsSignedIn, setPreviousIsSignedIn] = useState(isSignedIn)
  if (previousIsSignedIn !== isSignedIn) {
    setPreviousIsSignedIn(isSignedIn)
    setSubscribedBlocks([])
  }

  // 구독이 바뀌면 블록이 생기거나 없어지므로 다시 받는다
  const subscription = useKeywordSubscription(TECH_FEED_SUBSCRIPTION_API, {
    ...options,
    onSubscriptionChanged: async () => {
      const blocks = await getTechFeedSubscribedBlocks()
      if (isSignedInRef.current) {
        setSubscribedBlocks(blocks)
      }
    },
  })

  // [React] useEffect + [isSignedIn]: 처음, 그리고 로그인 상태가 바뀔 때마다 실행된다.
  // 비로그인이면 부르지 않는다 (서버가 401을 준다)
  useEffect(() => {
    if (!isSignedIn) {
      return
    }
    // 기다리는 사이에 로그아웃했으면 앞 계정의 응답을 버린다
    let isCancelled = false
    const loadSubscribedBlocks = async () => {
      try {
        const blocks = await getTechFeedSubscribedBlocks()
        if (!isCancelled) {
          setSubscribedBlocks(blocks)
        }
      } catch {
        if (!isCancelled) {
          setHasBlocksLoadError(true)
        }
      }
    }
    void loadSubscribedBlocks()
    return () => {
      isCancelled = true
    }
  }, [isSignedIn])

  return {
    ...subscription,
    subscribedBlocks,
    hasLoadError: subscription.hasLoadError || hasBlocksLoadError,
  }
}
