import { useEffect, useRef, useState } from 'react'
import { toErrorMessage } from '../../api/client'
import {
  createSubscription,
  deleteSubscription,
  getKeywordGroups,
  getMySubscriptions,
  type Keyword,
  type KeywordGroup,
} from '../../api/news'

type KeywordFileOptions = {
  // 로그인했는지. Workbench가 로그인 상태(useAuth)에서 넘겨준다
  isSignedIn: boolean
  // 비로그인으로 줄 옆을 눌렀을 때 (Workbench가 로그인 선택창을 연다, KEYWORD-P04)
  onSignInRequired: () => void
  // 구독, 해제가 성공했을 때 (Workbench가 구독한 키워드 기사 파일을 첫 페이지부터 다시 불러온다)
  onSubscriptionChanged: () => void
  // 구독, 해제가 실패했을 때 보여 줄 문장 (Workbench가 오른쪽 아래 알림 창에 띄운다).
  // 10개를 넘기면 서버 메시지 "구독은 10개까지 할 수 있습니다." (KEYWORD-P06)
  onError: (message: string) => void
}

// 키워드 파일(subscription/keywords)의 재료와 브레이크포인트 구독 (KEYWORD-04, #177)
// - keywordGroups: 구독할 수 있는 키워드. 로그인과 상관없이 처음 한 번 받는다
// - subscribedKeywordIds: 내가 구독한 키워드 id. 로그인했을 때만 받고, 이 줄에 점(브레이크포인트)이 찍힌다
// - toggleSubscription: 줄 옆을 누르면 구독이면 해제, 아니면 구독한다
export function useKeywordFile({
  isSignedIn,
  onSignInRequired,
  onSubscriptionChanged,
  onError,
}: KeywordFileOptions) {
  // [React] useState: 구독할 수 있는 키워드 묶음. 받기 전에는 빈 목록이라 파일에 맨 위 주석만 보인다
  const [keywordGroups, setKeywordGroups] = useState<KeywordGroup[]>([])
  // [React] useState: 구독한 키워드 id 모음. 바뀌면 에디터가 점을 다시 찍는다
  const [subscribedKeywordIds, setSubscribedKeywordIds] = useState<Set<number>>(
    new Set(),
  )
  const [hasLoadError, setHasLoadError] = useState(false)
  // [React] useRef: 구독, 해제 요청을 보내는 중인지. 화면에 보일 값이 아니라서 state 대신 ref에 둔다.
  // 같은 줄을 빠르게 두 번 눌러도 앞 요청이 끝나기 전에는 다음 요청을 보내지 않는다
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

  // 로그인 상태가 바뀌면(로그인, 로그아웃) 앞 계정의 점을 지운다. 로그인이면 아래 effect가 새로 받아 다시 찍는다.
  // [React] 그리는 중에 setState를 부르면 React가 바뀐 값으로 곧바로 다시 그린다 (useSubscribedNews와 같은 방법)
  if (previousIsSignedIn !== isSignedIn) {
    setPreviousIsSignedIn(isSignedIn)
    setSubscribedKeywordIds(new Set())
  }

  // [React] useEffect + []: 처음 그려진 뒤 한 번만 실행된다. 키워드 목록은 로그인과 상관없다
  useEffect(() => {
    let isCancelled = false
    const loadKeywordGroups = async () => {
      try {
        const groups = await getKeywordGroups()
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
  // 로그인했으면 내 구독 목록을 받아 이미 구독한 줄에 점을 찍는다 (새로고침해도 점이 남는 이유)
  useEffect(() => {
    if (!isSignedIn) {
      return
    }
    // 기다리는 사이에 로그아웃했으면 앞 계정의 구독 목록을 버린다
    let isCancelled = false
    const loadMySubscriptions = async () => {
      try {
        const mySubscriptions = await getMySubscriptions()
        if (!isCancelled) {
          setSubscribedKeywordIds(
            new Set(
              mySubscriptions.subscriptions.map(
                (subscription) => subscription.keywordId,
              ),
            ),
          )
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
  // 점은 서버가 성공이라고 답한 뒤에만 바꾼다. 먼저 찍고 실패하면 지우는 방식은 점이 깜빡인다.
  // 10개 넘었는지는 화면에서 세지 않고 서버(409)에 맡긴다. 다른 탭에서 한 구독까지 같은 기준으로 센다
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
        await deleteSubscription(keywordId)
      } else {
        await createSubscription(keyword.word)
      }
      // 기다리는 사이 로그아웃했으면 점을 찍지 않는다 (로그아웃할 때 점을 모두 지웠다)
      if (!isSignedInRef.current) {
        return
      }
      // [React] setState(이전 값 => 새 값): 기다리는 동안 바뀌었을 수 있는 지금 값(previous)에서 이 키워드만 바꾼다.
      // Set은 고치지 않고 새로 만들어야 React가 바뀐 것을 알아채고 다시 그린다
      setSubscribedKeywordIds((previous) =>
        isSubscribed
          ? toIdsWithout(previous, keywordId)
          : toIdsWith(previous, keywordId),
      )
      onSubscriptionChanged()
    } catch (error) {
      onError(toErrorMessage(error))
    } finally {
      isTogglingRef.current = false
    }
  }

  return {
    keywordGroups,
    subscribedKeywordIds,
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

// id를 넣은 새 Set (구독했을 때)
function toIdsWith(ids: Set<number>, keywordId: number): Set<number> {
  return new Set([...ids, keywordId])
}

// id를 뺀 새 Set (해제했을 때)
function toIdsWithout(ids: Set<number>, keywordId: number): Set<number> {
  return new Set([...ids].filter((id) => id !== keywordId))
}
