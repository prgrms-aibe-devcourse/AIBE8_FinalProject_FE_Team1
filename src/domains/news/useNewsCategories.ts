import { useEffect, useRef, useState } from 'react'
import type { CursorResponse } from '../../api/cursorResponse'
import {
  getNewsArticles,
  getNewsCategories,
  type NewsArticle,
  type NewsBlock,
  type NewsCategoryResponse,
} from '../../api/news'

// 다음에 불러올 페이지: 어느 블록의 어디부터인지. cursor가 없으면 그 블록의 첫 페이지
type NextPage = {
  block: NewsBlock
  cursor: string | undefined
}

// 화면이 들고 있는 카테고리 파일 하나: 카테고리 정보 + 지금까지 불러온 기사
export type NewsCategory = NewsCategoryResponse & {
  // realTimeNews 블록에서 지금까지 불러온 기사
  articles: NewsArticle[]
  // 뉴스 블록(NewsData.io)에서 지금까지 불러온 기사. 실시간을 다 불러온 뒤부터 채워진다
  newsArticles: NewsArticle[]
  // 다음에 불러올 페이지. undefined면 두 블록 모두 끝까지 불러왔다
  nextPage: NextPage | undefined
}

// 화면이 열릴 때 카테고리 목록과 카테고리마다 realTimeNews 첫 20개를 받아 온다.
// 뉴스 파일을 끝까지 스크롤하면 loadMore로 다음 20개를 이어 붙인다 (서비스 정책 NEWS-P02·P03)
export function useNewsCategories() {
  // [React] useState: 불러온 카테고리와 기사. 바뀌면 탐색기·에디터·검색이 다시 그려진다
  const [categories, setCategories] = useState<NewsCategory[]>([])
  const [hasLoadError, setHasLoadError] = useState(false)
  // 다시 받은 횟수. 바뀌면 아래 useEffect가 첫 페이지부터 다시 받는다 (탐색기 새로고침)
  const [reloadCount, setReloadCount] = useState(0)
  // [React] useRef: 지금 불러오는 중인 카테고리. 화면에 보일 값이 아니라서 state 대신 ref에 둔다.
  // 스크롤 끝 이벤트가 여러 번 와도 같은 페이지를 두 번 요청하지 않게 막는다
  const loadingCategoriesRef = useRef(new Set<string>())

  // [React] useEffect + [reloadCount]: 화면이 처음 그려진 뒤와 새로고침할 때마다 실행된다
  useEffect(() => {
    // 받아 오기 전에 화면이 사라졌으면 결과를 버린다
    let isCancelled = false

    const loadCategories = async () => {
      try {
        const categoryResponses = await getNewsCategories()
        // 카테고리마다 realTimeNews 첫 페이지를 동시에 요청한다
        const firstPages = await Promise.all(
          categoryResponses.map((response) =>
            getNewsArticles(response.category, 'REALTIME'),
          ),
        )
        if (!isCancelled) {
          setHasLoadError(false)
          setCategories(
            categoryResponses.map((response, index) => ({
              ...response,
              articles: firstPages[index].items,
              newsArticles: [],
              nextPage: toNextPage('REALTIME', firstPages[index]),
            })),
          )
        }
      } catch {
        if (!isCancelled) {
          setHasLoadError(true)
        }
      }
    }

    void loadCategories()
    return () => {
      isCancelled = true
    }
  }, [reloadCount])

  const reload = () => setReloadCount((count) => count + 1)

  // 카테고리 하나의 다음 20개를 불러와 이어 붙인다. 더 없거나 이미 불러오는 중이면 아무것도 안 한다
  const loadMore = async (category: string) => {
    const target = categories.find((item) => item.category === category)
    const nextPage = target?.nextPage
    if (nextPage === undefined || loadingCategoriesRef.current.has(category)) {
      return
    }

    loadingCategoriesRef.current.add(category)
    try {
      const page = await getNewsArticles(
        category,
        nextPage.block,
        nextPage.cursor,
      )
      // [React] setState(이전 값 => 새 값): 기다리는 동안 다른 카테고리가 바뀌었을 수 있어서
      // 지금 들고 있는 목록(previous)을 받아 이 카테고리만 바꾼다
      setCategories((previous) =>
        previous.map((item) =>
          item.category === category ? appendPage(item, nextPage, page) : item,
        ),
      )
    } catch {
      setHasLoadError(true)
    } finally {
      loadingCategoriesRef.current.delete(category)
    }
  }

  // 카테고리 하나의 남은 기사를 끝까지 불러오고, 다 불러온 카테고리를 돌려준다.
  // 터미널 cat은 스크롤로 더 불러올 수 없어서 찍기 전에 이걸로 끝까지 받는다
  const loadAll = async (
    category: string,
  ): Promise<NewsCategory | undefined> => {
    let target = categories.find((item) => item.category === category)
    if (target === undefined) {
      return undefined
    }
    while (target.nextPage !== undefined) {
      const nextPage: NextPage = target.nextPage
      const page = await getNewsArticles(
        category,
        nextPage.block,
        nextPage.cursor,
      )
      target = appendPage(target, nextPage, page)
    }
    const loadedCategory = target
    setCategories((previous) =>
      previous.map((item) =>
        item.category === category ? loadedCategory : item,
      ),
    )
    return loadedCategory
  }

  return { categories, hasLoadError, loadMore, loadAll, reload }
}

// 받은 페이지를 그 블록 목록 뒤에 붙이고 다음에 불러올 곳을 정한다
function appendPage(
  category: NewsCategory,
  loadedPage: NextPage,
  page: CursorResponse<NewsArticle>,
): NewsCategory {
  const isRealtime = loadedPage.block === 'REALTIME'
  return {
    ...category,
    articles: isRealtime
      ? [...category.articles, ...page.items]
      : category.articles,
    newsArticles: isRealtime
      ? category.newsArticles
      : [...category.newsArticles, ...page.items],
    nextPage: toNextPage(loadedPage.block, page),
  }
}

// 다음에 불러올 곳: 같은 블록에 더 있으면 그 블록의 다음 페이지,
// 실시간이 끝났으면 뉴스 블록 첫 페이지, 뉴스까지 끝났으면 없음
function toNextPage(
  block: NewsBlock,
  page: CursorResponse<NewsArticle>,
): NextPage | undefined {
  if (page.hasNext && page.nextCursor !== null) {
    return { block, cursor: page.nextCursor }
  }
  return block === 'REALTIME' ? { block: 'NEWS', cursor: undefined } : undefined
}
