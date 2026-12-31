import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { toErrorMessage, toErrorResponseStatus } from '../api/client'
import type { Keyword, KeywordGroup } from '../api/news'
import {
  toDeletedSubscriptions,
  toKeywordLines,
  type KeywordWord,
} from './keywordLines'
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
  // 구독, 해제가 실패했거나 줄을 지워 해제했을 때 보여 줄 문장 (Workbench가 오른쪽 아래 알림 창에 띄운다).
  // 10개를 넘기면 서버 메시지 "구독은 10개까지 할 수 있습니다." (KEYWORD-P06)
  onNotify: (message: string) => void
}

// 서버가 쓸 수 없다고(400) 답한 단어와 그 이유. 이 단어가 적힌 줄에 빨간 밑줄을 긋는다
export type RejectedWord = {
  word: string
  message: string
}

// 보고 있는 키워드 파일 하나의 상태. 파일을 떠나면 버린다
type OpenedFile = {
  // 사용자가 고친 글 (덧붙이기만 했으면 덧붙인 글)
  text: string
  // 구독 목록이 글에 들어간 때의 단어와 그 뒤에 점을 누른 단어. 떠날 때 이 중에서 사라진 단어를 찾는다.
  // undefined면 구독 목록이 아직 글에 들어가지 않았다
  trackedWords?: Set<string>
}

// 로그인한 계정에 딸린 값. 로그아웃하면 한꺼번에 처음 값으로 돌려 앞 계정의 단어가 남지 않게 한다
type AccountState = {
  // 구독한 키워드 id. 이 id의 단어가 적힌 줄에 점(브레이크포인트)이 찍힌다
  subscribedKeywordIds: Set<number>
  // 구독 중인 단어 중 기본 목록에 없는 것. 파일 맨 아래 "내가 추가한 단어" 묶음에 보인다
  customWords: Keyword[]
  // 서버가 알려 준 단어와 키워드 id. 내가 쓴 별칭(Anthropic)도 대표 단어(앤트로픽)의 id로 기억한다
  learnedKeywordIds: Map<string, number>
  rejectedWords: RejectedWord[]
  // 줄을 지우고 떠나서 해제하는 중인 키워드 id. 서버의 답이 오기 전에도 다시 연 파일에 보이지 않게 가린다
  releasingKeywordIds: Set<number>
  // 파일 경로마다 보고 있는 키워드 파일의 상태. 메모리에만 둔다
  openedFiles: Record<string, OpenedFile>
  // 내 구독 목록을 받았는지
  hasLoadedSubscriptions: boolean
}

const EMPTY_ACCOUNT_STATE: AccountState = {
  subscribedKeywordIds: new Set(),
  customWords: [],
  learnedKeywordIds: new Map(),
  rejectedWords: [],
  releasingKeywordIds: new Set(),
  openedFiles: {},
  hasLoadedSubscriptions: false,
}

// 키워드 파일 하나의 재료와 브레이크포인트 구독 (KEYWORD-04, #177, 직접 쓴 단어 #349).
// 뉴스(useKeywordFile)와 테크 피드(useTechFeedSubscription)가 각자 한 번씩 부른다. 두 구독은 따로 센다
export function useKeywordSubscription(
  api: KeywordSubscriptionApi,
  {
    isSignedIn,
    onSignInRequired,
    onSubscriptionChanged,
    onNotify,
  }: KeywordSubscriptionOptions,
) {
  // [React] useState: 구독할 수 있는 키워드 묶음. 받기 전에는 빈 목록이라 파일에 맨 위 주석만 보인다
  const [keywordGroups, setKeywordGroups] = useState<KeywordGroup[]>([])
  // [React] useState: 계정에 딸린 값 묶음. 바뀌면 에디터가 점과 밑줄을 다시 그린다
  const [account, setAccount] = useState(EMPTY_ACCOUNT_STATE)
  // [React] useState: 로그아웃한 횟수. 바뀌면 에디터가 키워드 파일을 새로 만들어 실행 취소로도 앞 계정의 글이 돌아오지 않는다
  const [signOutCount, setSignOutCount] = useState(0)
  // [React] useRef: account의 최신 값. 요청을 기다린 뒤에는 함수가 만들어질 때의 account가 옛 값이라서 여기서 읽는다
  const accountRef = useRef(account)
  const [hasLoadError, setHasLoadError] = useState(false)
  // [React] useRef: 구독, 해제 요청을 보내는 중인지. 화면에 보일 값이 아니라서 state 대신 ref에 둔다.
  // 같은 줄을 빠르게 두 번 눌러도 앞 요청이 끝나기 전에는 다음 요청을 보내지 않는다
  const isTogglingRef = useRef(false)
  // [React] useRef: 마지막으로 보낸 요청. 다음 요청은 이 요청이 끝난 뒤에 보내서 구독과 해제의 순서가 바뀌지 않게 한다
  const lastRequestRef = useRef<Promise<void>>(Promise.resolve())
  // [React] useRef: 키워드 파일을 떠난 횟수. 요청을 기다리는 사이에 떠났는지 볼 때 쓴다
  const leaveCountRef = useRef(0)
  // [React] useRef: 로그아웃한 횟수의 최신 값. 요청을 기다린 뒤 달라졌으면 앞 계정의 요청이라 결과를 버린다.
  // 로그인 여부로 보면, 그사이 다른 계정으로 로그인한 것을 알 수 없다
  const signOutCountRef = useRef(signOutCount)
  // [React] useLayoutEffect: useEffect와 같지만 화면이 바뀌는 즉시 실행된다.
  // 늦으면 그 틈에 온 응답이 앞 계정의 값을 되살릴 수 있다
  useLayoutEffect(() => {
    if (signOutCountRef.current !== signOutCount) {
      signOutCountRef.current = signOutCount
      accountRef.current = EMPTY_ACCOUNT_STATE
    }
  }, [signOutCount])

  // account를 바꾸는 유일한 방법. ref와 state를 같이 바꿔 둘이 어긋나지 않게 한다 (로그아웃만 따로 비운다)
  const updateAccount = (change: (current: AccountState) => AccountState) => {
    accountRef.current = change(accountRef.current)
    setAccount(accountRef.current)
  }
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
          // 기다리는 동안 사용자가 쓴 글은 그대로 두고 구독만 채운다
          accountRef.current = {
            ...accountRef.current,
            subscribedKeywordIds: new Set(
              subscriptions.map((keyword) => keyword.keywordId),
            ),
            customWords: subscriptions.filter((keyword) => keyword.userAdded),
            learnedKeywordIds: new Map(
              subscriptions.map(({ word, keywordId }) => [word, keywordId]),
            ),
            hasLoadedSubscriptions: true,
          }
          setAccount(accountRef.current)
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
  const toKeywordIdByWord = ({ learnedKeywordIds }: AccountState) =>
    new Map([
      ...keywordGroups
        .flatMap((group) => group.keywords)
        .map(({ word, keywordId }) => [word, keywordId] as const),
      ...learnedKeywordIds,
    ])
  const keywordIdByWord = toKeywordIdByWord(account)
  // 화면에 보일 구독. 줄을 지워 해제하는 중인 단어는 뺀다
  const subscribedKeywordIds = withoutIds(
    account.subscribedKeywordIds,
    account.releasingKeywordIds,
  )
  const customWords = account.customWords.filter(
    ({ keywordId }) => !account.releasingKeywordIds.has(keywordId),
  )

  // 줄 옆을 눌렀을 때: 비로그인이면 로그인 선택창, 구독한 단어면 해제, 아니면 구독.
  // 점은 서버가 성공이라고 답한 뒤에만 바꾼다. 먼저 찍고 실패하면 지우는 방식은 점이 깜빡인다.
  // 10개 넘었는지는 화면에서 세지 않고 서버(409)에 맡긴다. 다른 탭에서 한 구독까지 같은 기준으로 센다
  const toggleSubscription = async (path: string, word: string) => {
    if (!isSignedIn) {
      onSignInRequired()
      return
    }
    if (isTogglingRef.current) {
      return
    }

    isTogglingRef.current = true
    const keywordId = keywordIdByWord.get(word)
    const isSubscribed =
      keywordId !== undefined && subscribedKeywordIds.has(keywordId)
    updateAccount((current) => withTrackedWord(current, path, word))
    const request = sendToggleRequest(
      lastRequestRef.current,
      word,
      isSubscribed ? keywordId : undefined,
    )
    lastRequestRef.current = request
    await request
    isTogglingRef.current = false
  }

  // 앞 요청이 끝나면 구독(subscribedId가 없을 때)하거나 해제한다. 실패해도 에러를 던지지 않고 화면에 알린다
  const sendToggleRequest = async (
    previousRequest: Promise<void>,
    word: string,
    subscribedId: number | undefined,
  ) => {
    const leaveCount = leaveCountRef.current
    const isSignedOut = () => signOutCountRef.current !== signOutCount
    await previousRequest
    if (isSignedOut()) {
      return
    }
    try {
      if (subscribedId !== undefined) {
        await api.deleteSubscription(subscribedId)
        // 기다리는 사이 로그아웃했으면 바꾸지 않는다 (로그아웃할 때 모두 지웠다)
        if (isSignedOut()) {
          return
        }
        updateAccount((current) => withoutSubscription(current, subscribedId))
      } else {
        const keyword = await api.createSubscription(word)
        if (isSignedOut()) {
          return
        }
        const isListed = keywordGroups.some((group) =>
          group.keywords.some((item) => item.keywordId === keyword.keywordId),
        )
        updateAccount((current) => {
          const next = withSubscription(current, word, keyword, isListed)
          // 기다리는 사이 떠났다가 다시 열었으면, 새로 만든 글에 이 단어가 없으므로 덧붙인다
          return leaveCountRef.current === leaveCount
            ? next
            : withAppendRequested(next)
        })
      }
      await onSubscriptionChanged()
    } catch (error) {
      if (isSignedOut()) {
        return
      }
      // 쓸 수 없는 단어(400)는 알림 대신 그 줄에 이유를 보여 준다. 이미 떠났으면 줄이 없으므로 알림으로 알린다
      if (
        toErrorResponseStatus(error) === 400 &&
        leaveCountRef.current === leaveCount
      ) {
        const rejectedWord = { word, message: toErrorMessage(error) }
        updateAccount((current) => ({
          ...current,
          rejectedWords: [
            ...current.rejectedWords.filter((item) => item.word !== word),
            rejectedWord,
          ],
        }))
        return
      }
      onNotify(toErrorMessage(error))
    }
  }

  // 에디터에서 글이 바뀔 때마다 부른다. 고친 글을 기억하고, 글에서 사라진 단어의 밑줄을 지운다
  const changeText = (path: string, text: string) => {
    const words = toWords(path, text)
    updateAccount((current) => ({
      ...current,
      openedFiles: {
        ...current.openedFiles,
        [path]: { ...current.openedFiles[path], text },
      },
      rejectedWords: current.rejectedWords.filter(({ word }) =>
        words.has(word),
      ),
    }))
  }

  // 빠진 단어를 덧붙인 뒤 에디터가 부른다. 이때 글에 있는 단어를 적어 두고, 떠날 때 사라진 단어를 찾는다
  const finishAppend = (path: string, text: string) => {
    changeText(path, text)
    updateAccount((current) => ({
      ...current,
      openedFiles: {
        ...current.openedFiles,
        [path]: { text, trackedWords: toWords(path, text) },
      },
    }))
  }

  // 키워드 파일을 떠날 때 부른다. 고친 글을 버리고, 줄을 지운 단어의 구독을 해제한다.
  // 버린 글이 있으면 true. 이때 Workbench가 에디터 파일을 새로 만든다
  const leaveFile = (path: string): boolean => {
    const file = accountRef.current.openedFiles[path]
    if (file === undefined) {
      return false
    }
    leaveCountRef.current += 1
    const deletedIds = findDeletedSubscriptions(path, file).map(
      ({ keywordId }) => keywordId,
    )
    updateAccount((current) => ({
      ...current,
      openedFiles: {},
      rejectedWords: [],
      releasingKeywordIds: new Set([
        ...current.releasingKeywordIds,
        ...deletedIds,
      ]),
    }))
    lastRequestRef.current = releaseDeletedSubscriptions(
      lastRequestRef.current,
      path,
      file,
      deletedIds,
    )
    return true
  }

  const findDeletedSubscriptions = (path: string, file: OpenedFile) =>
    toDeletedSubscriptions(
      {
        text: file.text,
        trackedWords: file.trackedWords,
        keywordIdByWord: toKeywordIdByWord(accountRef.current),
        subscribedKeywordIds: accountRef.current.subscribedKeywordIds,
      },
      toNewsCodeStyle(path),
    )

  // 떠난 파일에서 줄을 지운 단어를 서버에서도 해제하고 결과를 알림 하나로 알린다.
  // 보내던 구독 요청이 끝난 뒤에 다시 비교해야, 방금 구독한 단어의 줄을 지우고 떠난 경우도 빠지지 않는다
  const releaseDeletedSubscriptions = async (
    previousRequest: Promise<void>,
    path: string,
    file: OpenedFile,
    hiddenIds: number[],
  ) => {
    const isSignedOut = () => signOutCountRef.current !== signOutCount
    await previousRequest
    if (isSignedOut()) {
      return
    }

    const released: KeywordWord[] = []
    const errorMessages = new Set<string>()
    for (const keyword of findDeletedSubscriptions(path, file)) {
      try {
        await api.deleteSubscription(keyword.keywordId)
        released.push(keyword)
      } catch (error) {
        errorMessages.add(toErrorMessage(error))
      }
      // 기다리는 사이 로그아웃했으면 남은 요청을 보내지 않는다. 다른 계정의 구독을 해제할 수 있다
      if (isSignedOut()) {
        return
      }
    }

    updateAccount((current) => {
      const next = {
        ...released.reduce(
          (account, { keywordId }) => withoutSubscription(account, keywordId),
          current,
        ),
        releasingKeywordIds: withoutIds(
          current.releasingKeywordIds,
          new Set(hiddenIds),
        ),
      }
      // 실패한 단어는 구독이 그대로다. 그사이 파일을 다시 열었으면 가려 둔 단어를 덧붙인다
      return errorMessages.size > 0 ? withAppendRequested(next) : next
    })
    if (released.length > 0) {
      try {
        await onSubscriptionChanged()
      } catch (error) {
        errorMessages.add(toErrorMessage(error))
      }
    }
    if (isSignedOut()) {
      return
    }
    const messages = [
      ...(released.length > 0
        ? [
            `${released.map(({ word }) => word).join(', ')} 구독을 해제했습니다.`,
          ]
        : []),
      ...errorMessages,
    ]
    if (messages.length > 0) {
      onNotify(messages.join(' '))
    }
  }

  return {
    keywordGroups,
    subscribedKeywordIds,
    customWords,
    rejectedWords: account.rejectedWords,
    // 이 파일에서 고친 글. 고친 적이 없으면 undefined
    getEditedText: (path: string) => account.openedFiles[path]?.text,
    keywordIdByWord,
    signOutCount,
    hasLoadError,
    // 내 구독 목록을 받았는데 이 파일에 아직 덧붙이지 않았는지
    needsAppend: (path: string) =>
      account.hasLoadedSubscriptions &&
      account.openedFiles[path]?.trackedWords === undefined,
    toggleSubscription,
    changeText,
    finishAppend,
    leaveFile,
  }
}

export type KeywordSubscription = ReturnType<typeof useKeywordSubscription>

function withoutIds(ids: Set<number>, removedIds: Set<number>): Set<number> {
  return new Set([...ids].filter((id) => !removedIds.has(id)))
}

function toWords(path: string, text: string): Set<string> {
  return new Set(
    toKeywordLines(text, toNewsCodeStyle(path)).map((line) => line.word),
  )
}

// 점을 누른 단어를 적어 둔다. 구독 목록이 들어간 뒤에 새로 쓴 단어도 떠날 때 비교하려고
function withTrackedWord(
  account: AccountState,
  path: string,
  word: string,
): AccountState {
  const file = account.openedFiles[path]
  if (file?.trackedWords === undefined) {
    return account
  }
  return {
    ...account,
    openedFiles: {
      ...account.openedFiles,
      [path]: { ...file, trackedWords: new Set([...file.trackedWords, word]) },
    },
  }
}

// 열려 있는 파일에 빠진 "내가 추가한 단어"를 다시 덧붙이게 한다
function withAppendRequested(account: AccountState): AccountState {
  return {
    ...account,
    openedFiles: Object.fromEntries(
      Object.entries(account.openedFiles).map(([path, { text }]) => [
        path,
        { text },
      ]),
    ),
  }
}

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
    subscribedKeywordIds: withoutIds(
      account.subscribedKeywordIds,
      new Set([keywordId]),
    ),
    customWords: account.customWords.filter(
      (keyword) => keyword.keywordId !== keywordId,
    ),
  }
}
