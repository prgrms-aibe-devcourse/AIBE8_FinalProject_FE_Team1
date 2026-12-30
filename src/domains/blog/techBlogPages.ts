import type { CursorResponse } from '../../api/cursorResponse'
import type {
  TechBlogArticle,
  TechBlogCompanyResponse,
} from '../../api/techBlog'
import type { TechBlogCompany } from './techBlogFile'

// 회사마다 요청한 첫 페이지의 결과를 회사 파일로 바꾼다 (#367).
// 실패한 회사는 전에 받은 글(previous)이 있으면 그대로 두고, 없으면 실패했다고 표시한다
export function toCompanies(
  responses: TechBlogCompanyResponse[],
  firstPages: PromiseSettledResult<CursorResponse<TechBlogArticle>>[],
  previous: TechBlogCompany[],
): TechBlogCompany[] {
  return responses.map((response, index) => {
    const company = {
      ...response,
      articles: [],
      nextCursor: undefined,
      isLoadFailed: true,
    }
    const firstPage = firstPages[index]
    if (firstPage.status === 'fulfilled') {
      return appendPage(company, firstPage.value)
    }
    return (
      previous.find(({ sourceId }) => sourceId === response.sourceId) ?? company
    )
  })
}

// 더 받을 글이 있거나, 첫 페이지를 받지 못해 다시 받아야 하면 true
export function canLoadMore(company: TechBlogCompany): boolean {
  return company.isLoadFailed || company.nextCursor !== undefined
}

// 받은 페이지를 그 회사 글 목록 뒤에 붙이고 다음 커서를 정한다
export function appendPage(
  company: TechBlogCompany,
  page: CursorResponse<TechBlogArticle>,
): TechBlogCompany {
  return {
    ...company,
    articles: [...company.articles, ...page.items],
    nextCursor:
      page.hasNext && page.nextCursor !== null ? page.nextCursor : undefined,
    isLoadFailed: false,
  }
}
