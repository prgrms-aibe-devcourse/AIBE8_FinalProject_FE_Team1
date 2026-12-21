import type { NewsArticle } from '../../api/news'
import { toComment, type NewsCodeStyle } from '../../vscode/newsCodeStyles'
import { toArticleFields } from './toNewsFileContent'

// 구독한 키워드 기사 파일은 뉴스 폴더 안 subscription 폴더에 하나 있다 (KEYWORD-05, #173).
// 파일 경로는 폴더 구조 테마마다 달라서 vscode/workspaceLayout.ts가 정한다

// 파일 안의 배열 이름. 에디터 위 경로 표시줄(src > news > subscription > subscribed.tsx > subscribedNews)에도 보인다
export const SUBSCRIBED_NEWS_VARIABLE_NAME = 'subscribedNews'

// 화면이 들고 있는 구독한 키워드 기사.
// - signedOut: 비로그인이라 불러오지 않았다 (파일에는 안내 주석만 보인다)
// - loaded: 지금까지 불러온 기사 + 다음 페이지 커서. nextCursor가 undefined면 끝까지 불러왔다
export type SubscribedNews =
  | { status: 'signedOut' }
  | {
      status: 'loaded'
      articles: NewsArticle[]
      nextCursor: string | undefined
    }

// 구독한 키워드 기사를 에디터에 열 파일 내용으로 바꾼다.
//   // 구독한 키워드 기사 — 최신순
//   // Powered by NewsData.io API — https://newsdata.io
//   const subscribedNews = [ { title, content, link, source, date }, ... ]
// 필드는 카테고리 파일과 같다 (toArticleFields).
// style: 파일 언어(.tsx·.java·.py …)에 맞는 배열 모양 (#157). 위 예시는 JS 모양이다
export function toSubscribedNewsFileContent(
  subscribedNews: SubscribedNews,
  style: NewsCodeStyle,
): string {
  if (subscribedNews.status === 'signedOut') {
    return toFileText(
      [toComment(style, '로그인하면 구독한 키워드의 기사가 보입니다')],
      style,
    )
  }

  const lines = [
    toComment(style, '구독한 키워드 기사 — 최신순'),
    // 이 목록에는 NewsData.io 기사가 섞이는데 응답에 블록 구분이 없어 어느 기사인지 알 수 없다.
    // 그래서 NewsData.io 약관과 서비스 정책 NEWS-P08의 출처 표시를 항상 맨 위에 둔다
    toComment(style, 'Powered by NewsData.io API — https://newsdata.io'),
    ...style.toArrayLines(
      SUBSCRIBED_NEWS_VARIABLE_NAME,
      subscribedNews.articles.map(toArticleFields),
    ),
  ]
  if (subscribedNews.articles.length === 0) {
    lines.push(toComment(style, '구독한 키워드에 걸린 기사가 없습니다'))
  }
  // 아직 불러올 기사가 남아 있으면 맨 아래에서 알려 준다
  if (subscribedNews.nextCursor !== undefined) {
    lines.push('', toComment(style, '스크롤하면 20개씩 더 불러옵니다'))
  }
  return toFileText(lines, style)
}

// 줄들을 파일 언어의 틀(Java 클래스, Python 모듈 …)로 감싸고 마지막 줄바꿈을 붙인다
function toFileText(lines: string[], style: NewsCodeStyle): string {
  return [...style.wrapFile(lines), ''].join('\n')
}
