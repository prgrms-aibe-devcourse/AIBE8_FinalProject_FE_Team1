import type {
  GeekNewsArticle,
  HackerNewsItem,
  HackerNewsItems,
} from '../../api/techFeed'

// 테크 피드 파일은 탐색기의 src/techfeed 폴더 안 언어별 폴더(ko·en)에 하나씩 있다 (요구사항 FEED-01, 서비스 정책 POL-FEED-10)
export const GEEKNEWS_FILE_PATH = 'src/techfeed/ko/geeknews.ts'
export const HACKER_NEWS_FILE_PATH = 'src/techfeed/en/hackernews.ts'
export const TECH_FEED_FILE_PATHS = [GEEKNEWS_FILE_PATH, HACKER_NEWS_FILE_PATH]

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
export function toGeekNewsFileContent(geekNews: GeekNews): string {
  const lines = [
    '// GeekNews · 최근 7일 · 최신순',
    ...toArrayLines(
      GEEKNEWS_VARIABLE_NAME,
      geekNews.articles.map(toGeekNewsArticleBlock),
    ),
  ]
  // 아직 불러올 글이 남아 있으면 맨 아래에서 알려 준다
  if (geekNews.nextCursor !== undefined) {
    lines.push('', '// 스크롤하면 20개씩 더 불러옵니다')
  }
  return [...lines, ''].join('\n')
}

// Hacker News 글을 에디터에 열 파일 내용으로 바꾼다. 인기글·최신글 두 블록이다 (서비스 정책 POL-FEED-11).
//   // Hacker News — 인기글 10개 · 인기 순위순
//   const 인기글 = [ { title, link, discussion, source, date }, ... ]
//   // Hacker News — 최신글 30개 · 최신순
//   const 최신글 = [ ... ]
export function toHackerNewsFileContent(hackerNews: HackerNewsItems): string {
  return [
    '// Hacker News — 인기글 10개 · 인기 순위순',
    ...toArrayLines(
      HACKER_NEWS_TOP_VARIABLE_NAME,
      hackerNews.top.map(toHackerNewsItemBlock),
    ),
    '',
    '// Hacker News — 최신글 30개 · 최신순',
    ...toArrayLines(
      HACKER_NEWS_LATEST_VARIABLE_NAME,
      hackerNews.latest.map(toHackerNewsItemBlock),
    ),
    '',
  ].join('\n')
}

// 배열 줄들. 글이 없으면 빈 배열과 안내 주석을 보여 준다 (서비스 정책 테크 피드 예외 「블록에 글이 없다」)
function toArrayLines(variableName: string, blocks: string[]): string[] {
  if (blocks.length === 0) {
    return [`const ${variableName} = []`, '// 아직 수집한 글이 없습니다']
  }
  return [`const ${variableName} = [`, ...blocks, ']']
}

// GeekNews 글 하나를 { title, content, link, source, date } 블록으로 바꾼다.
// JSON.stringify로 감싸면 따옴표가 들어간 제목도 깨지지 않는 문자열이 된다
function toGeekNewsArticleBlock(article: GeekNewsArticle): string {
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

// HN 글 하나를 { title, link, discussion, source, date } 블록으로 바꾼다.
// 요약은 없고 토론 링크가 있다. 원문이 없는 글(Ask HN)은 link가 곧 토론 링크라 discussion 줄을 빼고 한 번만 보여 준다
function toHackerNewsItemBlock(item: HackerNewsItem): string {
  const lines = [
    '  {',
    `    title: ${JSON.stringify(item.title)},`,
    `    link: ${JSON.stringify(item.link)},`,
  ]
  if (item.discussionLink !== null) {
    lines.push(`    discussion: ${JSON.stringify(item.discussionLink)},`)
  }
  lines.push(
    `    source: ${JSON.stringify('Hacker News')},`,
    `    date: ${JSON.stringify(item.date)},`,
    '  },',
  )
  return lines.join('\n')
}
