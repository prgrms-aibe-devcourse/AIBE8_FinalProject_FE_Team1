import { useEffect, useRef, useState } from 'react'
import { toErrorMessage, toErrorResponseStatus } from '../api/client'
import type { Keyword, KeywordGroup } from '../api/news'
import { toKeywordLines } from './keywordLines'
import { toNewsCodeStyle } from './newsCodeStyles'

// 구독 API 묶음. 뉴스와 테크 피드는 주소만 다르고 하는 일이 같아서, 각 도메인이 자기 api 함수를 넘긴다.
// 컴포넌트 밖에 한 번만 만든 객체를 넘겨야 한다. 그릴 때마다 새로 만들면 목록을 끝없이 다시 받는다
export type KeywordSubscriptionApi = {
  getKeywordGroups: () => Promise<KeywordGroup[]>
  getMySubscriptions: () => Promise<{
    subscriptions: (Keyword & { userAdded: boolean })[]
  }>
  // 별칭을 보내면 대표 단어를 돌려준다 (Anthropic → 앤트로픽)
  createSubscription: (word: string) => Promise<Keyword>
  deleteSubscription: (keywordId: number) => Promise<void>
}

export type KeywordSubscriptionOptions = {
  // 로그인했는지. Workbench가 로그인 상태(useAuth)에서 넘겨준다
  isSignedIn: boolean
  // 비로그인으로 줄 옆을 눌렀을 때 (Workbench가 로그인 선택창을 연다, KEYWORD-P04)
  onSignInRequired: () => void
  // 구독, 해제가 성공했을 때 (구독한 글 파일을 다시 불러온다)
  onSubscriptionChanged: () => void | Promise<void>
  // 구독, 해제가 실패했을 때 보여 줄 문장 (Workbench가 오른쪽 아래 알림 창에 띄운다).
  // 10개를 넘기면 서버 메시지 "구독은 10개까지 할 수 있습니다." (KEYWORD-P06)
  onError: (message: string) => void
}

// 서버가 쓸 수 없다고(400) 답한 단어와 그 이유. 이 단어가 적힌 줄에 빨간 밑줄을 긋는다
export type RejectedWord = {
  word: string
  message: string
}

// 로그인한 계정에 딸린 값. 로그아웃하면 한꺼번에 처음 값으로 돌려 앞 계정의 단어가 남지 않게 한다
type AccountState = {
  // 구독한 키워드 id. 이 id의 단어가 적힌 줄에 점(브레이크포인트)이 찍힌다
  subscribedKeywordIds: Set<number>
  // 기본 목록에 없는 단어. 파일 맨 아래 "내가 추가한 단어" 묶음에 보인다. 해제해도 줄은 남으므로 여기서 빼지 않는다
  customWords: Keyword[]
  // 서버가 알려 준 단어와 키워드 id. 내가 쓴 별칭(Anthropic)도 대표 단어(앤트로픽)의 id로 기억한다
  learnedKeywordIds: Map<string, number>
  rejectedWords: RejectedWord[]
  // 파일 경로마다 사용자가 고친 글. 메모리에만 둔다. 고친 적 없는 파일은 없다
  editedTextByPath: Record<string, string>
  // 내 구독 목록을 받았는지
  hasLoadedSubscriptions: boolean
  // 받은 목록에서 빠진 단어를 이미 덧붙인 파일. 한 번만 덧붙여야 사용자가 지운 줄이 다시 생기지 않는다
  appendedPaths: Set<string>
}

const EMPTY_ACCOUNT_STATE: AccountState = {
  subscribedKeywordIds: new Set(),
  customWords: [],
  learnedKeywordIds: new Map(),
  rejectedWords: [],
  editedTextByPath: {},
  hasLoadedSubscriptions: false,
  appendedPaths: new Set(),
}

// 키워드 파일 하나의 재료와 브레이크포인트 구독 (KEYWORD-04, #177, 직접 쓴 단어 #349).
// 뉴스(useKeywordFile)와 테크 피드(useTechFeedSubscription)가 각자 한 번씩 부른다. 두 구독은 따로 센다
export function useKeywordSubscription(
  api: KeywordSubscriptionApi,
  {
    isSignedIn,
    onSignInRequired,
    onSubscriptionChanged,
    onError,
  }: KeywordSubscriptionOptions,
) {
  // [React] useState: 구독할 수 있는 키워드 묶음. 받기 전에는 빈 목록이라 파일에 맨 위 주석만 보인다
  const [keywordGroups, setKeywordGroups] = useState<KeywordGroup[]>([])
  // [React] useState: 계정에 딸린 값 묶음. 바뀌면 에디터가 점과 밑줄을 다시 그린다
  const [account, setAccount] = useState(EMPTY_ACCOUNT_STATE)
  // [React] useState: 로그아웃한 횟수. 바뀌면 에디터가 키워드 파일을 새로 만들어 실행 취소로도 앞 계정의 글이 돌아오지 않는다
  const [signOutCount, setSignOutCount] = useState(0)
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

  // 로그아웃하면 앞 계정의 점, 단어, 고친 글을 지운다.
  // 로그인할 때는 지우지 않는다. 로그인하지 않고 쓴 단어가 로그인한 뒤에도 남아야 한다.
  // [React] 그리는 중에 setState를 부르면 React가 바뀐 값으로 곧바로 다시 그린다 (useSubscribedNews와 같은 방법)
  if (previousIsSignedIn !== isSignedIn) {
    setPreviousIsSignedIn(isSignedIn)
    if (!isSignedIn) {
      setAccount(EMPTY_ACCOUNT_STATE)
      setSignOutCount(signOutCount + 1)
    }
  }

  // [React] useEffect + [api]: api는 바뀌지 않으므로 처음 그려진 뒤 한 번만 실행된다. 키워드 목록은 로그인과 상관없다
  useEffect(() => {
    let isCancelled = false
    const loadKeywordGroups = async () => {
      try {
        const groups = await api.getKeywordGroups()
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
  }, [api])

  // [React] useEffect + [api, isSignedIn]: 처음, 그리고 로그인 상태가 바뀔 때마다 실행된다.
  // 로그인했으면 내 구독 목록을 받아 이미 구독한 줄에 점을 찍는다 (새로고침해도 점이 남는 이유)
  useEffect(() => {
    if (!isSignedIn) {
      return
    }
    // 기다리는 사이에 로그아웃했으면 앞 계정의 구독 목록을 버린다
    let isCancelled = false
    const loadMySubscriptions = async () => {
      try {
        const { subscriptions } = await api.getMySubscriptions()
        if (!isCancelled) {
          // [React] setState(이전 값 => 새 값): 기다리는 동안 사용자가 쓴 글은 그대로 두고 구독만 채운다
          setAccount((current) => ({
            ...current,
            subscribedKeywordIds: new Set(
              subscriptions.map((keyword) => keyword.keywordId),
            ),
            customWords: subscriptions.filter((keyword) => keyword.userAdded),
            learnedKeywordIds: new Map(
              subscriptions.map(({ word, keywordId }) => [word, keywordId]),
            ),
            hasLoadedSubscriptions: true,
          }))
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
  }, [api, isSignedIn])

  // 단어로 키워드 id를 찾는 표: 기본 목록의 단어 + 서버가 알려 준 단어(직접 쓴 단어, 별칭)
  const keywordIdByWord = new Map([
    ...keywordGroups
      .flatMap((group) => group.keywords)
      .map(({ word, keywordId }) => [word, keywordId] as const),
    ...account.learnedKeywordIds,
  ])

  // 줄 옆을 눌렀을 때: 비로그인이면 로그인 선택창, 구독한 단어면 해제, 아니면 구독.
  // 점은 서버가 성공이라고 답한 뒤에만 바꾼다. 먼저 찍고 실패하면 지우는 방식은 점이 깜빡인다.
  // 10개 넘었는지는 화면에서 세지 않고 서버(409)에 맡긴다. 다른 탭에서 한 구독까지 같은 기준으로 센다
  const toggleSubscription = async (word: string) => {
    if (!isSignedIn) {
      onSignInRequired()
      return
    }
    if (isTogglingRef.current) {
      return
    }

    isTogglingRef.current = true
    const keywordId = keywordIdByWord.get(word)
    try {
      if (
        keywordId !== undefined &&
        account.subscribedKeywordIds.has(keywordId)
      ) {
        await api.deleteSubscription(keywordId)
        // 기다리는 사이 로그아웃했으면 바꾸지 않는다 (로그아웃할 때 모두 지웠다)
        if (!isSignedInRef.current) {
          return
        }
        setAccount((current) => withoutSubscription(current, keywordId))
      } else {
        const keyword = await api.createSubscription(word)
        if (!isSignedInRef.current) {
          return
        }
        const isListed = keywordGroups.some((group) =>
          group.keywords.some((item) => item.keywordId === keyword.keywordId),
        )
        setAccount((current) =>
          withSubscription(current, word, keyword, isListed),
        )
      }
      await onSubscriptionChanged()
    } catch (error) {
      // 쓸 수 없는 단어(400)는 알림 대신 그 줄에 이유를 보여 준다
      if (toErrorResponseStatus(error) === 400) {
        const rejectedWord = { word, message: toErrorMessage(error) }
        setAccount((current) => ({
          ...current,
          rejectedWords: [
            ...current.rejectedWords.filter((item) => item.word !== word),
            rejectedWord,
          ],
        }))
        return
      }
      onError(toErrorMessage(error))
    } finally {
      isTogglingRef.current = false
    }
  }

  // 에디터에서 글이 바뀔 때마다 부른다. 고친 글을 기억하고, 글에서 사라진 단어의 밑줄을 지운다
  const changeText = (path: string, text: string) => {
    const words = new Set(
      toKeywordLines(text, toNewsCodeStyle(path)).map((line) => line.word),
    )
    setAccount((current) => ({
      ...current,
      editedTextByPath: { ...current.editedTextByPath, [path]: text },
      rejectedWords: current.rejectedWords.filter(({ word }) =>
        words.has(word),
      ),
    }))
  }

  // 빠진 단어를 덧붙인 뒤 에디터가 부른다. 같은 파일에 다시 덧붙이지 않게 적어 둔다
  const finishAppend = (path: string, text: string) => {
    changeText(path, text)
    setAccount((current) => ({
      ...current,
      appendedPaths: new Set([...current.appendedPaths, path]),
    }))
  }

  return {
    keywordGroups,
    subscribedKeywordIds: account.subscribedKeywordIds,
    customWords: account.customWords,
    rejectedWords: account.rejectedWords,
    editedTextByPath: account.editedTextByPath,
    keywordIdByWord,
    signOutCount,
    hasLoadError,
    // 내 구독 목록을 받았는데 이 파일에 아직 덧붙이지 않았는지
    needsAppend: (path: string) =>
      account.hasLoadedSubscriptions && !account.appendedPaths.has(path),
    toggleSubscription,
    changeText,
    finishAppend,
  }
}

export type KeywordSubscription = ReturnType<typeof useKeywordSubscription>

// 구독한 뒤의 값. 내가 쓴 단어(word)와 서버가 돌려준 대표 단어를 같은 키워드 id로 기억한다.
// Set과 Map은 고치지 않고 새로 만들어야 React가 바뀐 것을 알아채고 다시 그린다
function withSubscription(
  account: AccountState,
  word: string,
  keyword: Keyword,
  isListed: boolean,
): AccountState {
  const isKnownCustomWord = account.customWords.some(
    (item) => item.keywordId === keyword.keywordId,
  )
  return {
    ...account,
    subscribedKeywordIds: new Set([
      ...account.subscribedKeywordIds,
      keyword.keywordId,
    ]),
    customWords:
      isListed || isKnownCustomWord
        ? account.customWords
        : [...account.customWords, keyword],
    learnedKeywordIds: new Map([
      ...account.learnedKeywordIds,
      [word, keyword.keywordId],
      [keyword.word, keyword.keywordId],
    ]),
    rejectedWords: account.rejectedWords.filter((item) => item.word !== word),
  }
}

function withoutSubscription(
  account: AccountState,
  keywordId: number,
): AccountState {
  return {
    ...account,
    subscribedKeywordIds: new Set(
      [...account.subscribedKeywordIds].filter((id) => id !== keywordId),
    ),
  }
}
