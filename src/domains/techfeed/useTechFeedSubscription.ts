import { useEffect, useRef, useState } from 'react'
import { toErrorMessage } from '../../api/client'
import type { CursorResponse } from '../../api/cursorResponse'
import type { Keyword, KeywordGroup } from '../../api/news'
import {
  createTechFeedSubscription,
  deleteTechFeedSubscription,
  getMyTechFeedSubscriptions,
  getTechFeedKeywordGroups,
  getTechFeedSubscribedArticles,
  type TechFeedSubscribedArticle,
} from '../../api/techFeed'
import type { TechFeedSubscribed } from './techFeedFiles'

const EMPTY_SUBSCRIBED: TechFeedSubscribed = {
  articles: [],
  nextCursor: undefined,
}

type TechFeedSubscriptionOptions = {
  // 구독, 해제가 실패했을 때 보여 줄 문장 (Workbench가 오른쪽 아래 알림 창에 띄운다).
  // 10개를 넘기면 서버 메시지 "구독은 10개까지 할 수 있습니다."
  onError: (message: string) => void
}

// 테크 피드 키워드 구독 (techfeed/subscribe 폴더). 뉴스 키워드 구독(useKeywordFile)과 따로 센다 (POL-FEED-19 · 23)
// - keywordGroups: 구독할 수 있는 키워드. 키워드 파일에 보인다
// - subscribedKeywordIds: 내가 구독한 키워드 id. 키워드 파일의 이 줄에 점(브레이크포인트)이 찍힌다
// - subscribed: 구독한 키워드가 들어간 글. 구독한 글 파일에 보이고, 끝까지 스크롤하면 20개씩 이어 붙인다
// 점은 서버가 성공이라고 답한 뒤에만 바꾸고, 10개 제한은 화면에서 세지 않고 서버(409)에 맡긴다 (#177과 같은 방식)
// ※ 로그인 전 화면은 아직 정하지 않았다. 지금은 샘플 데이터라 로그인 없이도 동작한다
export function useTechFeedSubscription({
  onError,
}: TechFeedSubscriptionOptions) {
  // [React] useState: 받아 온 값. 바뀌면 키워드 파일의 점, 구독한 글 파일이 다시 그려진다
  const [keywordGroups, setKeywordGroups] = useState<KeywordGroup[]>([])
  // Set은 고치지 않고 새로 만들어야 React가 바뀐 것을 알아채고 다시 그린다
  const [subscribedKeywordIds, setSubscribedKeywordIds] = useState<Set<number>>(
    new Set(),
  )
  const [subscribed, setSubscribed] =
    useState<TechFeedSubscribed>(EMPTY_SUBSCRIBED)
  const [hasLoadError, setHasLoadError] = useState(false)
  // [React] useRef: 지금 요청을 보내는 중인지. 화면에 보일 값이 아니라 state 대신 ref에 둔다.
  // 같은 줄을 빠르게 두 번 누르거나 스크롤 끝 이벤트가 여러 번 와도 요청을 겹쳐 보내지 않는다
  const isTogglingRef = useRef(false)
  const isLoadingMoreRef = useRef(false)

  // [React] useEffect + []: 화면이 처음 그려진 뒤 한 번만 키워드 목록, 내 구독, 구독한 글 첫 20개를 받는다
  useEffect(() => {
    let isCancelled = false
    const loadFirst = async () => {
      try {
        // 세 요청은 서로 기다릴 필요가 없어 같이 보낸다
        const [groups, mySubscriptions, firstPage] = await Promise.all([
          getTechFeedKeywordGroups(),
          getMyTechFeedSubscriptions(),
          getTechFeedSubscribedArticles(),
        ])
        if (!isCancelled) {
          setKeywordGroups(groups)
          setSubscribedKeywordIds(
            new Set(
              mySubscriptions.subscriptions.map((keyword) => keyword.keywordId),
            ),
          )
          setSubscribed(appendPage(EMPTY_SUBSCRIBED, firstPage))
        }
      } catch {
        if (!isCancelled) {
          setHasLoadError(true)
        }
      }
    }
    void loadFirst()
    // [React] return 함수: 화면이 사라질 때 실행된다. 그 뒤에 온 응답은 버린다
    return () => {
      isCancelled = true
    }
  }, [])

  // 키워드 줄 옆을 눌렀을 때: 구독한 키워드면 해제, 아니면 구독.
  // 성공하면 점을 바꾸고, 어떤 글이 들어갈지가 바뀌었으니 구독한 글을 첫 페이지부터 다시 받는다
  const toggleSubscription = async (keywordId: number) => {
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
      // [React] setState(이전 값 => 새 값): 기다리는 동안 바뀌었을 수 있는 지금 값(previous)에서 이 키워드만 바꾼다
      setSubscribedKeywordIds((previous) =>
        isSubscribed
          ? new Set([...previous].filter((id) => id !== keywordId))
          : new Set([...previous, keywordId]),
      )
      setSubscribed(
        appendPage(EMPTY_SUBSCRIBED, await getTechFeedSubscribedArticles()),
      )
    } catch (error) {
      onError(toErrorMessage(error))
    } finally {
      isTogglingRef.current = false
    }
  }

  // 구독한 글 다음 20개를 불러와 이어 붙인다. 더 없거나 이미 불러오는 중이면 아무것도 안 한다
  const loadMoreSubscribed = async () => {
    const cursor = subscribed.nextCursor
    if (cursor === undefined || isLoadingMoreRef.current) {
      return
    }

    isLoadingMoreRef.current = true
    try {
      const page = await getTechFeedSubscribedArticles(cursor)
      setSubscribed((previous) => appendPage(previous, page))
    } catch {
      setHasLoadError(true)
    } finally {
      isLoadingMoreRef.current = false
    }
  }

  // 구독한 글을 끝까지 불러오고 돌려준다 (터미널 cat이 찍기 전에 쓴다)
  const loadAllSubscribed = async (): Promise<TechFeedSubscribed> => {
    let loaded = subscribed
    while (loaded.nextCursor !== undefined) {
      loaded = appendPage(
        loaded,
        await getTechFeedSubscribedArticles(loaded.nextCursor),
      )
    }
    const loadedSubscribed = loaded
    setSubscribed(loadedSubscribed)
    return loadedSubscribed
  }

  return {
    keywordGroups,
    subscribedKeywordIds,
    subscribed,
    hasLoadError,
    toggleSubscription,
    loadMoreSubscribed,
    loadAllSubscribed,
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

// 받은 페이지를 글 목록 뒤에 붙이고 다음 커서를 정한다
function appendPage(
  subscribed: TechFeedSubscribed,
  page: CursorResponse<TechFeedSubscribedArticle>,
): TechFeedSubscribed {
  return {
    articles: [...subscribed.articles, ...page.items],
    nextCursor:
      page.hasNext && page.nextCursor !== null ? page.nextCursor : undefined,
  }
}
