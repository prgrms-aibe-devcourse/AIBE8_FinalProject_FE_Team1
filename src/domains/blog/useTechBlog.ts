import { useEffect, useRef, useState } from 'react'
import { getTechBlogArticles, getTechBlogCompanies } from '../../api/techBlog'
import type { TechBlogCompany } from './techBlogFile'
import { appendPage, canLoadMore, toCompanies } from './techBlogPages'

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
        // 회사마다 첫 페이지를 동시에 요청한다. allSettled는 몇 곳이 실패해도 나머지 결과를 준다
        const firstPages = await Promise.allSettled(
          companyResponses.map((response) =>
            getTechBlogArticles(response.sourceId),
          ),
        )
        if (!isCancelled) {
          setHasLoadError(
            firstPages.some(({ status }) => status === 'rejected'),
          )
          setCompanies((previous) =>
            toCompanies(companyResponses, firstPages, previous),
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

  // 회사 하나의 다음 20개를 불러와 이어 붙인다. 첫 20개를 받지 못한 회사면 그것부터 다시 받는다. 더 없거나 이미 불러오는 중이면 아무것도 안 한다
  const loadMore = async (sourceId: number) => {
    const target = companies.find((company) => company.sourceId === sourceId)
    if (
      target === undefined ||
      !canLoadMore(target) ||
      loadingSourceIdsRef.current.has(sourceId)
    ) {
      return
    }

    loadingSourceIdsRef.current.add(sourceId)
    try {
      const page = await getTechBlogArticles(sourceId, target.nextCursor)
      setHasLoadError(false)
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
    while (canLoadMore(target)) {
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

  return {
    companies,
    // 한 곳을 다시 받았어도 다른 회사가 실패한 채로 있으면 true
    hasLoadError:
      hasLoadError || companies.some(({ isLoadFailed }) => isLoadFailed),
    loadMore,
    loadAll,
    reload,
  }
}
