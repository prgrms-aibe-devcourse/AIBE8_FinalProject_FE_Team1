import type { TechBlogArticle } from '../../api/techBlog'

// 기술 블로그 파일은 탐색기의 src/tech-blog 폴더 안에 하나만 있다 (요구사항 BLOG-01)
export const TECH_BLOG_FILE_PATH = 'src/tech-blog/techBlog.tsx'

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
export function toTechBlogFileContent(techBlog: TechBlog): string {
  const lines = ['// 기술 블로그 9곳 · 최신순', ...toArticleLines(techBlog)]
  // 아직 불러올 글이 남아 있으면 맨 아래에서 알려 준다
  if (techBlog.nextCursor !== undefined) {
    lines.push('', '// 스크롤하면 20개씩 더 불러옵니다')
  }
  return [...lines, ''].join('\n')
}

// 글이 없으면 빈 배열과 안내 주석을 보여 준다 (API 명세서 BLOG-02 화면 처리)
function toArticleLines(techBlog: TechBlog): string[] {
  if (techBlog.articles.length === 0) {
    return [
      `const ${TECH_BLOG_VARIABLE_NAME} = []`,
      '// 아직 수집한 글이 없습니다',
    ]
  }
  return [
    `const ${TECH_BLOG_VARIABLE_NAME} = [`,
    ...techBlog.articles.map(toTechBlogArticleBlock),
    ']',
  ]
}

// 글 하나를 { title, content, link, source, date } 블록으로 바꾼다. 뉴스 파일과 같은 모양이다.
// JSON.stringify로 감싸면 따옴표가 들어간 제목도 깨지지 않는 문자열이 된다
function toTechBlogArticleBlock(article: TechBlogArticle): string {
  return [
    '  {',
    `    title: ${JSON.stringify(article.title)},`,
    `    content: ${JSON.stringify(article.content)},`,
    `    link: ${JSON.stringify(article.link)},`,
    `    source: ${JSON.stringify(article.source)},`,
    `    date: ${JSON.stringify(article.date)},`,
    '  },',
  ].join('\n')
}
