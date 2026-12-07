import type { NewsArticle } from '../../api/news'
import type { NewsCategory } from './useNewsCategories'

// 뉴스 파일 안의 배열 이름. 에디터 위 경로 표시줄(src > news > ai.tsx > 실시간_뉴스)에도 보인다
export const REALTIME_NEWS_VARIABLE_NAME = '실시간_뉴스'

// 아래쪽 블록(NewsData.io) 배열 이름
export const NEWS_VARIABLE_NAME = '뉴스'

// 카테고리 하나를 에디터에 열 파일 내용으로 바꾼다 (와이어프레임 P-02b).
//   // AI — 실시간 뉴스 (이투데이 · TechCrunch) · 최신순
//   const 실시간_뉴스 = [ { title, content, link, source, date }, ... ]
//   // Powered by NewsData.io API — https://newsdata.io
//   const 뉴스 = [ ... ]
// 필드는 서비스 정책 NEWS-03과 같다. id는 화면에 보이지 않는다.
// 뉴스 블록은 실시간 기사를 끝까지 불러온 뒤 첫 페이지를 받아야 나타난다 (서비스 정책 NEWS-P02)
export function toNewsFileContent(category: NewsCategory): string {
  const lines = [
    `// ${category.name} — 실시간 뉴스 (이투데이 · TechCrunch) · 최신순`,
    ...toRealtimeNewsLines(category.articles),
  ]
  if (category.newsArticles.length > 0) {
    lines.push(
      '',
      // 출처 표시는 NewsData.io 약관과 서비스 정책 NEWS-P08에 따른 것이라 빼면 안 된다
      '// Powered by NewsData.io API — https://newsdata.io',
      `const ${NEWS_VARIABLE_NAME} = [`,
      ...category.newsArticles.map(toArticleBlock),
      ']',
    )
  }
  // 아직 불러올 기사가 남아 있으면 맨 아래에서 알려 준다
  if (category.nextPage !== undefined) {
    lines.push('', '// 스크롤하면 20개씩 더 불러옵니다')
  }
  return [...lines, ''].join('\n')
}

// 실시간_뉴스 배열 줄들. 기사가 없으면 빈 배열과 안내 주석을 보여 준다 (와이어프레임 P-02 예외 화면)
//   const 실시간_뉴스 = []
//   // 아직 기사가 없습니다
function toRealtimeNewsLines(articles: NewsArticle[]): string[] {
  if (articles.length === 0) {
    return [
      `const ${REALTIME_NEWS_VARIABLE_NAME} = []`,
      '// 아직 기사가 없습니다',
    ]
  }
  return [
    `const ${REALTIME_NEWS_VARIABLE_NAME} = [`,
    ...articles.map(toArticleBlock),
    ']',
  ]
}

// 기사 하나를 { title, content, link, source, date } 블록으로 바꾼다. 기술 블로그 파일(domains/blog)도 같이 쓴다.
// JSON.stringify로 감싸면 따옴표가 들어간 제목도 깨지지 않는 문자열이 된다
export function toArticleBlock(article: NewsArticle): string {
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
