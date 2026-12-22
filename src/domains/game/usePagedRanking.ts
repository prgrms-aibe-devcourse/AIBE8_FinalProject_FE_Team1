import { useEffect, useState } from 'react'
import { toErrorMessage, toErrorResponse } from '../../api/client'

// 랭킹을 받는 상태
// - loading: 받는 중 (처음, 또는 검색을 새로 했을 때)
// - loaded: 받음 (0명일 수도 있다)
// - needsLogin: 비로그인 (서버가 401)
// - failed: 그 밖의 실패. errorMessage에 문장
export type RankingStatus = 'loading' | 'loaded' | 'needsLogin' | 'failed'

// 서버에서 받는 한 쪽 (오목 OmokRanking, 대장간 ForgeRanking)
type RankingPage<Ranker> = {
  rankers: Ranker[]
  hasNext: boolean
}

// 닉네임 검색어와 쪽 번호(0부터)로 한 쪽을 받는 api/ 함수
type GetRankingPage<Ranker> = (
  nickname: string,
  page: number,
) => Promise<RankingPage<Ranker>>

// 받을 쪽. nickname이 빈 글자면 전체 랭킹, page는 0부터
type RankingQuery = {
  nickname: string
  page: number
}

// 20명씩 받는 랭킹 목록 (#203 오목 랭킹 탭에서 만들고, #207 대장간 무기 랭킹이 같이 쓴다).
// 탭이 열릴 때 1쪽을 받는다. 어떤 랭킹을 받을지는 getPage(api/ 함수)로 정한다.
// - search(닉네임): 그 글자가 들어간 회원만 다시 1쪽부터. 빈 글자면 전체 랭킹
// - loadMore(): 다음 20명을 아래에 붙인다
// 무엇을 받을지(query)를 state로 두고, query가 바뀔 때마다 받는다
export function usePagedRanking<Ranker>(getPage: GetRankingPage<Ranker>) {
  // [React] useState: 화면에 보일 값. 바뀌면 랭킹 탭이 다시 그려진다
  const [rankers, setRankers] = useState<Ranker[]>([])
  const [hasNext, setHasNext] = useState(false)
  const [status, setStatus] = useState<RankingStatus>('loading')
  const [errorMessage, setErrorMessage] = useState('')
  const [isLoadingMore, setIsLoadingMore] = useState(false)
  // 지금 받을(받은) 쪽. search·loadMore가 바꾸면 아래 useEffect가 그 쪽을 받는다
  const [query, setQuery] = useState<RankingQuery>({ nickname: '', page: 0 })

  // [React] useEffect + [query]: 처음 그려진 뒤, 그리고 query가 바뀔 때마다 그 쪽을 받는다.
  // 1쪽(0)이면 목록을 바꾸고, 그다음 쪽이면 아래에 붙인다
  useEffect(() => {
    let isCancelled = false
    const loadPage = async () => {
      try {
        const ranking = await getPage(query.nickname, query.page)
        if (isCancelled) {
          return
        }
        // [React] setState(이전 값 => 새 값): 다음 쪽이면 지금 목록(previous) 뒤에 붙인다
        setRankers((previous) =>
          query.page === 0
            ? ranking.rankers
            : [...previous, ...ranking.rankers],
        )
        setHasNext(ranking.hasNext)
        setStatus('loaded')
      } catch (error) {
        if (isCancelled) {
          return
        }
        const isNotLoggedIn =
          toErrorResponse(error)?.code === 'UNAUTHORIZED_EXCEPTION'
        setStatus(isNotLoggedIn ? 'needsLogin' : 'failed')
        setErrorMessage(toErrorMessage(error))
      } finally {
        if (!isCancelled) {
          setIsLoadingMore(false)
        }
      }
    }
    void loadPage()
    // [React] return 함수: query가 다시 바뀌거나 탭이 사라질 때 실행된다.
    // 검색을 빠르게 바꾸면 늦게 온 이전 검색의 응답이 새 결과를 덮을 수 있어서, 그 뒤에 온 응답은 버린다
    return () => {
      isCancelled = true
    }
  }, [getPage, query])

  // 검색: 앞뒤 공백을 빼고 1쪽부터 다시 받는다. 받는 동안은 "불러오는 중".
  // 같은 검색어로 다시 찾아도 새 객체라 다시 받는다 (최신 랭킹)
  const search = (nickname: string) => {
    setStatus('loading')
    // [더 보기]를 받던 중이었어도 그 응답은 버려지니 버튼을 다시 누를 수 있게 한다
    setIsLoadingMore(false)
    setQuery({ nickname: nickname.trim(), page: 0 })
  }

  // [더 보기]: 같은 검색어로 다음 쪽. 받는 중이면 다시 보내지 않는다
  const loadMore = () => {
    if (isLoadingMore || !hasNext) {
      return
    }
    setIsLoadingMore(true)
    setQuery((previous) => ({ ...previous, page: previous.page + 1 }))
  }

  return {
    rankers,
    hasNext,
    status,
    errorMessage,
    // 지금 목록을 만든 검색어 (0명일 때 안내 문장에 쓴다)
    nickname: query.nickname,
    isLoadingMore,
    search,
    loadMore,
  }
}
