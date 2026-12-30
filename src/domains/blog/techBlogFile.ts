import type {
  TechBlogArticle,
  TechBlogCompanyResponse,
} from '../../api/techBlog'
import {
  toComment,
  type ArticleField,
  type NewsCodeStyle,
} from '../../shared/newsCodeStyles'

// 기술 블로그 폴더(tech-blog) 안에 회사마다 파일이 하나씩 있다 (요구사항 BLOG-01, #166).
// 파일 경로는 폴더 구조 테마마다 달라서 vscode/workspaceLayout.ts가 정한다 (#137)

// 기술 블로그 파일 안의 배열 이름. 에디터 위 경로 표시줄(src > tech-blog > toss.tsx > 기술_블로그)에도 보인다
export const TECH_BLOG_VARIABLE_NAME = '기술_블로그'

// 화면이 들고 있는 회사 파일 하나: 회사 정보 + 지금까지 불러온 글 + 다음 페이지 커서
export type TechBlogCompany = TechBlogCompanyResponse & {
  articles: TechBlogArticle[]
  // 다음에 불러올 커서. undefined면 끝까지 불러왔다
  nextCursor: string | undefined
  // 첫 20개를 받지 못했으면 true (#367)
  isLoadFailed: boolean
}

// 회사 하나의 글을 에디터에 열 파일 내용으로 바꾼다 (와이어프레임 P-03a).
//   // 토스 기술 블로그 · 최신순
//   const 기술_블로그 = [ { title, content, link, source, date }, ... ]
// 뉴스와 같은 모양이다: content는 요약, source는 회사 이름, link는 원문 주소
// style: 파일 언어(.tsx·.java·.py …)에 맞는 배열 모양 (#157). 위 예시는 JS 모양이다
export function toTechBlogFileContent(
  company: TechBlogCompany,
  style: NewsCodeStyle,
): string {
  const lines = [
    toComment(style, `${company.name} 기술 블로그 · 최신순`),
    ...toArticleLines(company, style),
  ]
  // 맨 아래에서 더 불러올 글이 남았는지 알려 준다. 글이 없을 때는 toArticleLines가 따로 알려 준다
  if (company.nextCursor !== undefined) {
    lines.push('', toComment(style, '스크롤하면 20개씩 더 불러옵니다'))
  } else if (company.articles.length > 0) {
    lines.push('', toComment(style, '마지막 글입니다'))
  }
  return [...style.wrapFile(lines), ''].join('\n')
}

// 글이 없으면 빈 배열과 안내 주석을 보여 준다 (API 명세서 BLOG-02 화면 처리)
function toArticleLines(
  company: TechBlogCompany,
  style: NewsCodeStyle,
): string[] {
  const lines = style.toArrayLines(
    TECH_BLOG_VARIABLE_NAME,
    company.articles.map(toTechBlogArticleFields),
  )
  if (company.isLoadFailed) {
    lines.push(
      toComment(
        style,
        '글을 불러오지 못했습니다. 이 파일을 다시 열면 또 불러옵니다',
      ),
    )
  } else if (company.articles.length === 0) {
    lines.push(toComment(style, '아직 수집한 글이 없습니다'))
  }
  return lines
}

// 글 하나를 { title, content, link, source, date } 필드로 바꾼다. 뉴스 파일과 같은 모양이다
function toTechBlogArticleFields(article: TechBlogArticle): ArticleField[] {
  return [
    { name: 'title', value: article.title },
    { name: 'content', value: article.content },
    { name: 'link', value: article.link },
    { name: 'source', value: article.source },
    { name: 'date', value: article.date },
  ]
}
