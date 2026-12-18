import type {
  GeekNewsArticle,
  HackerNewsItem,
  HackerNewsItems,
} from '../../api/techFeed'
import {
  toComment,
  type ArticleField,
  type NewsCodeStyle,
} from '../../vscode/newsCodeStyles'

// 테크 피드 파일은 탐색기의 techfeed 폴더 안 언어별 폴더(ko·en)에 하나씩 있다 (요구사항 FEED-01, 서비스 정책 POL-FEED-10).
// 파일 경로는 폴더 구조 테마마다 달라서 vscode/workspaceLayout.ts가 정한다 (#137)

// 파일 안의 배열 이름. 에디터 위 경로 표시줄(src > techfeed > ko > geeknews.ts > 긱뉴스)에도 보인다
export const GEEKNEWS_VARIABLE_NAME = '긱뉴스'
export const HACKER_NEWS_TOP_VARIABLE_NAME = '인기글'
export const HACKER_NEWS_LATEST_VARIABLE_NAME = '최신글'

// 화면이 들고 있는 GeekNews 글: 지금까지 불러온 글 + 다음 페이지 커서
export type GeekNews = {
  articles: GeekNewsArticle[]
  // 다음에 불러올 커서. undefined면 끝까지 불러왔다
  nextCursor: string | undefined
}

// GeekNews 글을 에디터에 열 파일 내용으로 바꾼다.
//   // GeekNews · 최근 7일 · 최신순
//   const 긱뉴스 = [ { title, content, link, source, date }, ... ]
// 뉴스와 같은 모양이다: content는 요약, link는 원문 주소 (서비스 정책 POL-FEED-12)
// style: 파일 언어(.ts·.java·.py …)에 맞는 배열 모양 (#157). 위 예시는 JS 모양이다
export function toGeekNewsFileContent(
  geekNews: GeekNews,
  style: NewsCodeStyle,
): string {
  const lines = [
    toComment(style, 'GeekNews · 최근 7일 · 최신순'),
    ...toArrayLines(
      GEEKNEWS_VARIABLE_NAME,
      geekNews.articles.map(toGeekNewsArticleFields),
      style,
    ),
  ]
  // 아직 불러올 글이 남아 있으면 맨 아래에서 알려 준다
  if (geekNews.nextCursor !== undefined) {
    lines.push('', toComment(style, '스크롤하면 20개씩 더 불러옵니다'))
  }
  return [...style.wrapFile(lines), ''].join('\n')
}

// Hacker News 글을 에디터에 열 파일 내용으로 바꾼다. 인기글·최신글 두 블록이다 (서비스 정책 POL-FEED-11).
//   // Hacker News — 인기글 10개 · 인기 순위순
//   const 인기글 = [ { title, link, discussion, source, date }, ... ]
//   // Hacker News — 최신글 30개 · 최신순
//   const 최신글 = [ ... ]
export function toHackerNewsFileContent(
  hackerNews: HackerNewsItems,
  style: NewsCodeStyle,
): string {
  const lines = [
    toComment(style, 'Hacker News — 인기글 10개 · 인기 순위순'),
    ...toArrayLines(
      HACKER_NEWS_TOP_VARIABLE_NAME,
      hackerNews.top.map(toHackerNewsItemFields),
      style,
    ),
    '',
    toComment(style, 'Hacker News — 최신글 30개 · 최신순'),
    ...toArrayLines(
      HACKER_NEWS_LATEST_VARIABLE_NAME,
      hackerNews.latest.map(toHackerNewsItemFields),
      style,
    ),
  ]
  return [...style.wrapFile(lines), ''].join('\n')
}

// 배열 줄들. 글이 없으면 빈 배열과 안내 주석을 보여 준다 (서비스 정책 테크 피드 예외 「블록에 글이 없다」)
function toArrayLines(
  variableName: string,
  articles: ArticleField[][],
  style: NewsCodeStyle,
): string[] {
  const lines = style.toArrayLines(variableName, articles)
  if (articles.length === 0) {
    lines.push(toComment(style, '아직 수집한 글이 없습니다'))
  }
  return lines
}

// GeekNews 글 하나를 { title, content, link, source, date } 필드로 바꾼다
function toGeekNewsArticleFields(article: GeekNewsArticle): ArticleField[] {
  return [
    { name: 'title', value: article.title },
    { name: 'content', value: article.content },
    { name: 'link', value: article.link },
    { name: 'source', value: article.source },
    { name: 'date', value: article.date },
  ]
}

// HN 글 하나를 { title, link, discussion, source, date } 필드로 바꾼다.
// 요약은 없고 토론 링크가 있다. 원문이 없는 글(Ask HN)은 link가 곧 토론 링크라 discussion을 빼고 한 번만 보여 준다
function toHackerNewsItemFields(item: HackerNewsItem): ArticleField[] {
  const fields = [
    { name: 'title', value: item.title },
    { name: 'link', value: item.link },
  ]
  if (item.discussionLink !== null) {
    fields.push({ name: 'discussion', value: item.discussionLink })
  }
  fields.push(
    { name: 'source', value: 'Hacker News' },
    { name: 'date', value: item.date },
  )
  return fields
}
