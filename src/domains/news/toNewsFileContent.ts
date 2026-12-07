import type { NewsArticle, NewsCategory } from '../../api/news'

// 뉴스 파일 안의 배열 이름. 에디터 위 경로 표시줄(src > news > ai.tsx > 실시간_뉴스)에도 보인다
export const REALTIME_NEWS_VARIABLE_NAME = '실시간_뉴스'

// 카테고리 하나를 에디터에 열 파일 내용으로 바꾼다 (와이어프레임 P-02b).
//   // AI — 실시간 뉴스 (이투데이 · TechCrunch) · 최신순
//   const 실시간_뉴스 = [ { title, content, link, source, date }, ... ]
// 필드는 서비스 정책 NEWS-03과 같다. id는 화면에 보이지 않는다
export function toNewsFileContent(category: NewsCategory): string {
  const articleBlocks = category.articles.map(toArticleBlock)

  return [
    `// ${category.name} — 실시간 뉴스 (이투데이 · TechCrunch) · 최신순`,
    `const ${REALTIME_NEWS_VARIABLE_NAME} = [`,
    ...articleBlocks,
    ']',
    '',
  ].join('\n')
}

// JSON.stringify로 감싸면 따옴표가 들어간 제목도 깨지지 않는 문자열이 된다
function toArticleBlock(article: NewsArticle): string {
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
