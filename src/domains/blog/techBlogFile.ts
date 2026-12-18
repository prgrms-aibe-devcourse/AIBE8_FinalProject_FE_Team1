import type { TechBlogArticle } from '../../api/techBlog'
import {
  toComment,
  type ArticleField,
  type NewsCodeStyle,
} from '../../vscode/newsCodeStyles'

// 기술 블로그 파일은 탐색기의 tech-blog 폴더 안에 하나만 있다 (요구사항 BLOG-01).
// 파일 경로는 폴더 구조 테마마다 달라서 vscode/workspaceLayout.ts가 정한다 (#137)

// 기술 블로그 파일 안의 배열 이름. 에디터 위 경로 표시줄(src > tech-blog > techBlog.tsx > 기술_블로그)에도 보인다
export const TECH_BLOG_VARIABLE_NAME = '기술_블로그'

// 화면이 들고 있는 기술 블로그 글: 지금까지 불러온 글 + 다음 페이지 커서
export type TechBlog = {
  articles: TechBlogArticle[]
  // 다음에 불러올 커서. undefined면 끝까지 불러왔다
  nextCursor: string | undefined
}

// 기술 블로그 글을 에디터에 열 파일 내용으로 바꾼다 (와이어프레임 P-03a).
//   // 기술 블로그 9곳 · 최신순
//   const 기술_블로그 = [ { title, content, link, source, date }, ... ]
// 뉴스와 같은 모양이다: content는 요약, source는 회사 이름, link는 원문 주소
// style: 파일 언어(.tsx·.java·.py …)에 맞는 배열 모양 (#157). 위 예시는 JS 모양이다
export function toTechBlogFileContent(
  techBlog: TechBlog,
  style: NewsCodeStyle,
): string {
  const lines = [
    toComment(style, '기술 블로그 9곳 · 최신순'),
    ...toArticleLines(techBlog, style),
  ]
  // 아직 불러올 글이 남아 있으면 맨 아래에서 알려 준다
  if (techBlog.nextCursor !== undefined) {
    lines.push('', toComment(style, '스크롤하면 20개씩 더 불러옵니다'))
  }
  return [...style.wrapFile(lines), ''].join('\n')
}

// 글이 없으면 빈 배열과 안내 주석을 보여 준다 (API 명세서 BLOG-02 화면 처리)
function toArticleLines(techBlog: TechBlog, style: NewsCodeStyle): string[] {
  const lines = style.toArrayLines(
    TECH_BLOG_VARIABLE_NAME,
    techBlog.articles.map(toTechBlogArticleFields),
  )
  if (techBlog.articles.length === 0) {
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
