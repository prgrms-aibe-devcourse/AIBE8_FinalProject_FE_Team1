import { useEffect, useRef, useState } from 'react'
import type { CursorResponse } from '../../api/cursorResponse'
import {
  getTechBlogArticles,
  getTechBlogCompanies,
  type TechBlogArticle,
} from '../../api/techBlog'
import type { TechBlogCompany } from './techBlogFile'

// 화면이 열릴 때 회사 목록과 회사마다 첫 20개를 받아 온다 (#166).
// 회사 파일을 끝까지 스크롤하면 loadMore로 그 회사의 다음 20개를 이어 붙인다 (서비스 정책 POL-BLOG-07)
export function useTechBlog() {
  // [React] useState: 불러온 회사와 글. 바뀌면 탐색기·에디터가 다시 그려진다
  const [companies, setCompanies] = useState<TechBlogCompany[]>([])
  const [hasLoadError, setHasLoadError] = useState(false)
  // 다시 받은 횟수. 바뀌면 아래 useEffect가 첫 페이지부터 다시 받는다 (탐색기 새로고침)
  const [reloadCount, setReloadCount] = useState(0)
  // [React] useRef: 지금 불러오는 중인 회사(sourceId). 화면에 보일 값이 아니라서 state 대신 ref에 둔다.
  // 스크롤 끝 이벤트가 여러 번 와도 같은 페이지를 두 번 요청하지 않게 막는다
  const loadingSourceIdsRef = useRef(new Set<number>())

  // [React] useEffect + [reloadCount]: 화면이 처음 그려진 뒤와 새로고침할 때마다 실행된다
  useEffect(() => {
    // 받아 오기 전에 화면이 사라졌으면 결과를 버린다
    let isCancelled = false

    const loadCompanies = async () => {
      try {
        const companyResponses = await getTechBlogCompanies()
        // 회사마다 첫 페이지를 동시에 요청한다
        const firstPages = await Promise.all(
          companyResponses.map((response) =>
            getTechBlogArticles(response.sourceId),
          ),
        )
        if (!isCancelled) {
          setHasLoadError(false)
          setCompanies(
            companyResponses.map((response, index) =>
              appendPage(
                { ...response, articles: [], nextCursor: undefined },
                firstPages[index],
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

    void loadCompanies()
    return () => {
      isCancelled = true
    }
  }, [reloadCount])

  const reload = () => setReloadCount((count) => count + 1)

  // 회사 하나의 다음 20개를 불러와 이어 붙인다. 더 없거나 이미 불러오는 중이면 아무것도 안 한다
  const loadMore = async (sourceId: number) => {
    const target = companies.find((company) => company.sourceId === sourceId)
    const cursor = target?.nextCursor
    if (cursor === undefined || loadingSourceIdsRef.current.has(sourceId)) {
      return
    }

    loadingSourceIdsRef.current.add(sourceId)
    try {
      const page = await getTechBlogArticles(sourceId, cursor)
      // [React] setState(이전 값 => 새 값): 기다리는 동안 다른 회사가 바뀌었을 수 있어서
      // 지금 들고 있는 목록(previous)을 받아 이 회사만 바꾼다
      setCompanies((previous) =>
        previous.map((company) =>
          company.sourceId === sourceId ? appendPage(company, page) : company,
        ),
      )
    } catch {
      setHasLoadError(true)
    } finally {
      loadingSourceIdsRef.current.delete(sourceId)
    }
  }

  // 회사 하나의 남은 글을 끝까지 불러오고, 다 불러온 회사를 돌려준다.
  // 터미널 cat은 스크롤로 더 불러올 수 없어서 찍기 전에 이걸로 끝까지 받는다
  const loadAll = async (
    sourceId: number,
  ): Promise<TechBlogCompany | undefined> => {
    let target = companies.find((company) => company.sourceId === sourceId)
    if (target === undefined) {
      return undefined
    }
    while (target.nextCursor !== undefined) {
      target = appendPage(
        target,
        await getTechBlogArticles(sourceId, target.nextCursor),
      )
    }
    const loadedCompany = target
    setCompanies((previous) =>
      previous.map((company) =>
        company.sourceId === sourceId ? loadedCompany : company,
      ),
    )
    return loadedCompany
  }

  return { companies, hasLoadError, loadMore, loadAll, reload }
}

// 받은 페이지를 그 회사 글 목록 뒤에 붙이고 다음 커서를 정한다
function appendPage(
  company: TechBlogCompany,
  page: CursorResponse<TechBlogArticle>,
): TechBlogCompany {
  return {
    ...company,
    articles: [...company.articles, ...page.items],
    nextCursor:
      page.hasNext && page.nextCursor !== null ? page.nextCursor : undefined,
  }
}
