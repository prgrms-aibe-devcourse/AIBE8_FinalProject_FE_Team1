import type { NewsArticle } from '../../api/news'
import {
  toComment,
  type ArticleField,
  type NewsCodeStyle,
} from '../../vscode/newsCodeStyles'
import type { NewsCategory } from './useNewsCategories'

// 뉴스 파일 안의 배열 이름. 에디터 위 경로 표시줄(src > news > ai.tsx > realTimeNews)에도 보인다
export const REALTIME_NEWS_VARIABLE_NAME = 'realTimeNews'

// 아래쪽 블록(NewsData.io) 배열 이름
export const NEWS_VARIABLE_NAME = 'news'

// 카테고리 하나를 에디터에 열 파일 내용으로 바꾼다 (와이어프레임 P-02b).
//   // AI — 실시간 뉴스 (이투데이 · TechCrunch) · 최신순
//   const realTimeNews = [ { title, content, link, source, date }, ... ]
//   // Powered by NewsData.io API — https://newsdata.io
//   const news = [ ... ]
// 필드는 서비스 정책 NEWS-03과 같다. id는 화면에 보이지 않는다.
// 뉴스 블록은 실시간 기사를 끝까지 불러온 뒤 첫 페이지를 받아야 나타난다 (서비스 정책 NEWS-P02)
// style: 파일 언어(.tsx·.java·.py …)에 맞는 배열 모양 (#157). 위 예시는 JS 모양이다
export function toNewsFileContent(
  category: NewsCategory,
  style: NewsCodeStyle,
): string {
  const lines = [
    toComment(
      style,
      `${category.name} — 실시간 뉴스 (이투데이 · TechCrunch) · 최신순`,
    ),
    ...toRealtimeNewsLines(category.articles, style),
  ]
  if (category.newsArticles.length > 0) {
    lines.push(
      '',
      // 출처 표시는 NewsData.io 약관과 서비스 정책 NEWS-P08에 따른 것이라 빼면 안 된다
      toComment(style, 'Powered by NewsData.io API — https://newsdata.io'),
      ...style.toArrayLines(
        NEWS_VARIABLE_NAME,
        category.newsArticles.map(toArticleFields),
      ),
    )
  }
  // 아직 불러올 기사가 남아 있으면 맨 아래에서 알려 준다
  if (category.nextPage !== undefined) {
    lines.push('', toComment(style, '스크롤하면 20개씩 더 불러옵니다'))
  }
  return [...style.wrapFile(lines), ''].join('\n')
}

// realTimeNews 배열 줄들. 기사가 없으면 빈 배열과 안내 주석을 보여 준다 (와이어프레임 P-02 예외 화면)
//   const realTimeNews = []
//   // 아직 기사가 없습니다
function toRealtimeNewsLines(
  articles: NewsArticle[],
  style: NewsCodeStyle,
): string[] {
  const lines = style.toArrayLines(
    REALTIME_NEWS_VARIABLE_NAME,
    articles.map(toArticleFields),
  )
  if (articles.length === 0) {
    lines.push(toComment(style, '아직 기사가 없습니다'))
  }
  return lines
}

// 기사 하나를 { title, content, link, source, date } 필드로 바꾼다. 구독한 키워드 기사 파일도 같은 필드를 쓴다 (subscribedNewsFile.ts)
export function toArticleFields(article: NewsArticle): ArticleField[] {
  return [
    { name: 'title', value: article.title },
    { name: 'content', value: article.content },
    { name: 'link', value: article.link },
    { name: 'source', value: article.source },
    { name: 'date', value: article.date },
  ]
}
