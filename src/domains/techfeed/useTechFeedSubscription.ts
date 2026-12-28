import { useEffect, useRef, useState } from 'react'
import { toErrorMessage } from '../../api/client'
import type { Keyword, KeywordGroup } from '../../api/news'
import {
  createTechFeedSubscription,
  deleteTechFeedSubscription,
  getMyTechFeedSubscriptions,
  getTechFeedKeywordGroups,
  getTechFeedSubscribedBlocks,
  type TechFeedSubscribedBlock,
} from '../../api/techFeed'

type TechFeedSubscriptionOptions = {
  // 로그인했는지. Workbench가 로그인 상태(useAuth)에서 넘겨준다
  isSignedIn: boolean
  // 비로그인으로 줄 옆을 눌렀을 때 (Workbench가 로그인 선택창을 연다)
  onSignInRequired: () => void
  // 구독, 해제가 실패했을 때 보여 줄 문장 (Workbench가 오른쪽 아래 알림 창에 띄운다).
  // 10개를 넘기면 서버 메시지 "구독은 10개까지 할 수 있습니다."
  onError: (message: string) => void
}

// 테크 피드 키워드 구독 (techfeed/subscription 폴더). 뉴스 키워드 구독(useKeywordFile)과 따로 센다 (POL-FEED-19 · 23)
// - keywordGroups: 구독할 수 있는 키워드. 로그인과 상관없이 처음 한 번 받고, 키워드 파일에 보인다
// - subscribedKeywordIds: 내가 구독한 키워드 id. 로그인했을 때만 받고, 키워드 파일의 이 줄에 점(브레이크포인트)이 찍힌다
// - subscribedBlocks: 구독한 키워드마다 최신 글 5개와 전체 글 수. 구독한 글 파일에 키워드마다 배열 하나로 보인다.
//   나머지 글은 변수 이름에 마우스를 올리면 뜨는 창(useKeywordArticles)이 따로 받는다
// 점은 서버가 성공이라고 답한 뒤에만 바꾸고, 10개 제한은 화면에서 세지 않고 서버(409)에 맡긴다 (#177과 같은 방식)
// 로그인 처리도 뉴스 키워드 파일과 같다: 비로그인이면 구독 API를 부르지 않고, 줄 옆을 누르면 로그인 선택창을 연다
export function useTechFeedSubscription({
  isSignedIn,
  onSignInRequired,
  onError,
}: TechFeedSubscriptionOptions) {
  // [React] useState: 받아 온 값. 바뀌면 키워드 파일의 점, 구독한 글 파일이 다시 그려진다
  const [keywordGroups, setKeywordGroups] = useState<KeywordGroup[]>([])
  // Set은 고치지 않고 새로 만들어야 React가 바뀐 것을 알아채고 다시 그린다
  const [subscribedKeywordIds, setSubscribedKeywordIds] = useState<Set<number>>(
    new Set(),
  )
  const [subscribedBlocks, setSubscribedBlocks] = useState<
    TechFeedSubscribedBlock[]
  >([])
  const [hasLoadError, setHasLoadError] = useState(false)
  // [React] useRef: 지금 구독, 해제 요청을 보내는 중인지. 화면에 보일 값이 아니라 state 대신 ref에 둔다.
  // 같은 줄을 빠르게 두 번 눌러도 요청을 겹쳐 보내지 않는다
  const isTogglingRef = useRef(false)

  // [React] useRef: 지금 로그인했는지. 요청을 기다린 뒤 "그사이 로그아웃했는지" 보려고 둔다.
  // 함수가 만들어질 때의 isSignedIn은 기다리는 동안 바뀌어도 그대로라서, 늘 최신 값이 들어 있는 ref로 본다
  const isSignedInRef = useRef(isSignedIn)
  // [React] useEffect(의존성 배열 없음): 그릴 때마다 실행돼 ref를 지금 로그인 상태로 맞춘다
  useEffect(() => {
    isSignedInRef.current = isSignedIn
  })
  // [React] useState: 마지막으로 본 로그인 여부. 그릴 때 지금 값과 비교해 로그인 상태가 바뀐 순간을 알아낸다
  const [previousIsSignedIn, setPreviousIsSignedIn] = useState(isSignedIn)

  // 로그인 상태가 바뀌면(로그인, 로그아웃) 앞 계정의 점과 글을 지운다. 로그인이면 아래 effect가 새로 받는다.
  // [React] 그리는 중에 setState를 부르면 React가 바뀐 값으로 곧바로 다시 그린다 (useKeywordFile과 같은 방법)
  if (previousIsSignedIn !== isSignedIn) {
    setPreviousIsSignedIn(isSignedIn)
    setSubscribedKeywordIds(new Set())
    setSubscribedBlocks([])
  }

  // [React] useEffect + []: 화면이 처음 그려진 뒤 한 번만 실행된다. 키워드 목록은 로그인과 상관없다
  useEffect(() => {
    let isCancelled = false
    const loadKeywordGroups = async () => {
      try {
        const groups = await getTechFeedKeywordGroups()
        if (!isCancelled) {
          setKeywordGroups(groups)
        }
      } catch {
        if (!isCancelled) {
          setHasLoadError(true)
        }
      }
    }
    void loadKeywordGroups()
    // [React] return 함수: 화면이 사라질 때 실행된다. 그 뒤에 온 응답은 버린다
    return () => {
      isCancelled = true
    }
  }, [])

  // [React] useEffect + [isSignedIn]: 처음, 그리고 로그인 상태가 바뀔 때마다 실행된다.
  // 로그인했으면 내 구독과 구독한 키워드 블록을 받는다. 비로그인이면 부르지 않는다 (서버가 401을 준다)
  useEffect(() => {
    if (!isSignedIn) {
      return
    }
    // 기다리는 사이에 로그아웃했으면 앞 계정의 응답을 버린다
    let isCancelled = false
    const loadMySubscriptions = async () => {
      try {
        // 두 요청은 서로 기다릴 필요가 없어 같이 보낸다
        const [mySubscriptions, blocks] = await Promise.all([
          getMyTechFeedSubscriptions(),
          getTechFeedSubscribedBlocks(),
        ])
        if (!isCancelled) {
          setSubscribedKeywordIds(
            new Set(
              mySubscriptions.subscriptions.map((keyword) => keyword.keywordId),
            ),
          )
          setSubscribedBlocks(blocks)
        }
      } catch {
        if (!isCancelled) {
          setHasLoadError(true)
        }
      }
    }
    void loadMySubscriptions()
    return () => {
      isCancelled = true
    }
  }, [isSignedIn])

  // 키워드 줄 옆을 눌렀을 때: 비로그인이면 로그인 선택창, 구독한 키워드면 해제, 아니면 구독.
  // 성공하면 점을 바꾸고, 블록이 생기거나 없어졌으니 구독한 키워드 블록을 다시 받는다
  const toggleSubscription = async (keywordId: number) => {
    if (!isSignedIn) {
      onSignInRequired()
      return
    }
    const keyword = findKeyword(keywordGroups, keywordId)
    if (keyword === undefined || isTogglingRef.current) {
      return
    }

    isTogglingRef.current = true
    const isSubscribed = subscribedKeywordIds.has(keywordId)
    try {
      if (isSubscribed) {
        await deleteTechFeedSubscription(keywordId)
      } else {
        await createTechFeedSubscription(keyword.word)
      }
      // 기다리는 사이 로그아웃했으면 점을 찍지 않는다 (로그아웃할 때 점을 모두 지웠다)
      if (!isSignedInRef.current) {
        return
      }
      // [React] setState(이전 값 => 새 값): 기다리는 동안 바뀌었을 수 있는 지금 값(previous)에서 이 키워드만 바꾼다
      setSubscribedKeywordIds((previous) =>
        isSubscribed
          ? new Set([...previous].filter((id) => id !== keywordId))
          : new Set([...previous, keywordId]),
      )
      const blocks = await getTechFeedSubscribedBlocks()
      if (isSignedInRef.current) {
        setSubscribedBlocks(blocks)
      }
    } catch (error) {
      onError(toErrorMessage(error))
    } finally {
      isTogglingRef.current = false
    }
  }

  return {
    keywordGroups,
    subscribedKeywordIds,
    subscribedBlocks,
    hasLoadError,
    toggleSubscription,
  }
}

function findKeyword(
  groups: KeywordGroup[],
  keywordId: number,
): Keyword | undefined {
  return groups
    .flatMap((group) => group.keywords)
    .find((keyword) => keyword.keywordId === keywordId)
}
