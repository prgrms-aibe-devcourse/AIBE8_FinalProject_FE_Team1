import type { KeywordGroup, NewsCategoryResponse } from '../../api/news'
import type {
  GeekNewsArticle,
  HackerNewsItem,
  HackerNewsItems,
  TechFeedSubscribedArticle,
  TechFeedSubscribedBlock,
} from '../../api/techFeed'
import type { KeywordLine } from '../news/keywordFile'
import {
  toComment,
  type ArticleField,
  type NewsCodeStyle,
} from '../../shared/newsCodeStyles'
import {
  toKeywordBlocksFile,
  type KeywordBlocksFile,
} from '../../shared/keywordBlocksFile'

// 테크 피드 파일은 탐색기의 techfeed 폴더 안에 있다 (요구사항 FEED-01, 서비스 정책 POL-FEED-10).
//   techfeed/hackernews/hackernews.tsx, techfeed/geeknews/geeknews.tsx  ← 출처별 폴더에 파일 하나씩
//   techfeed/subscription/keywords.tsx   ← 구독할 수 있는 키워드 목록. 브레이크포인트로 구독한다
//   techfeed/subscription/subscribed.tsx ← 구독한 키워드가 들어간 글 (GeekNews·HN, 최신순)
// 파일 경로는 폴더 구조 테마마다 달라서 vscode/workspaceLayout.ts가 정한다 (#137)

// 파일 안의 배열 이름. 에디터 위 경로 표시줄(src > techfeed > ko > geeknews.ts > 긱뉴스)에도 보인다
export const GEEKNEWS_VARIABLE_NAME = '긱뉴스'
export const HACKER_NEWS_TOP_VARIABLE_NAME = '인기글'
export const HACKER_NEWS_LATEST_VARIABLE_NAME = '최신글'
export const TECH_FEED_KEYWORDS_VARIABLE_NAME = '구독_키워드'
export const TECH_FEED_SUBSCRIBED_VARIABLE_NAME = '구독한_글'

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
//   // Hacker News — 인기글 30개 · 인기 순위순
//   const 인기글 = [ { title, link, discussion, source, date }, ... ]
//   // Hacker News — 최신글 50개 · 최신순
//   const 최신글 = [ ... ]
// 받은 글을 모두 보여 준다. 주석의 개수도 받은 글 수라서 서버가 개수를 바꿔도 맞는다
export function toHackerNewsFileContent(
  hackerNews: HackerNewsItems,
  style: NewsCodeStyle,
): string {
  const lines = [
    toComment(
      style,
      `Hacker News — 인기글 ${hackerNews.top.length}개 · 인기 순위순`,
    ),
    ...toArrayLines(
      HACKER_NEWS_TOP_VARIABLE_NAME,
      hackerNews.top.map(toHackerNewsItemFields),
      style,
    ),
    '',
    toComment(
      style,
      `Hacker News — 최신글 ${hackerNews.latest.length}개 · 최신순`,
    ),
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

// ─── 구독 (techfeed/subscription 폴더) ───

// 테크 피드 키워드 목록 파일 하나. 뉴스 키워드 파일(news/keywordFile.ts)과 같은 모양
// - content: 에디터와 터미널 cat에 보일 글
// - keywordLines: 키워드가 있는 줄의 줄 번호(1부터)와 그 키워드 id. 이 줄들만 브레이크포인트로 구독할 수 있다
export type TechFeedKeywordsFile = {
  content: string
  keywordLines: KeywordLine[]
}

const KEYWORDS_HEADER =
  '테크 피드 구독 키워드 — 줄 번호 옆을 누르면 구독 (최대 10개)'

// 구독할 수 있는 키워드를 배열 하나에 한 줄씩 쓰고, 카테고리는 배열 안 주석으로 나눈다.
//   // 테크 피드 구독 키워드 — 줄 번호 옆을 누르면 구독 (최대 10개)
//   const 구독_키워드 = [
//     // AI
//     "LLM",       ← 이 줄 번호와 LLM의 keywordId를 keywordLines에 같이 넣는다
//     "에이전트",
//     // 개발/기술
//     "Rust",
//   ]
// 글은 구독 상태와 상관없이 늘 같다. 구독은 줄 옆 점으로만 보인다
// (글이 바뀌면 Monaco가 찍혀 있던 점을 다른 줄로 옮겨서, 구독 수 같은 바뀌는 값은 글에 넣지 않는다)
// categories: 카테고리 이름(예: 개발/기술)을 주석에 쓰려고 받는다. 못 찾으면 카테고리 값(예: DEV)을 쓴다
export function toTechFeedKeywordsFile(
  groups: KeywordGroup[],
  categories: NewsCategoryResponse[],
  style: NewsCodeStyle,
): TechFeedKeywordsFile {
  const keywords = groups.flatMap((group) => group.keywords)
  // 배열 모양(Java는 List.of, 마지막 칸 쉼표 등)은 newsCodeStyles가 정한다. keywords[i]는 arrayLines[i + 1]에 있다
  const arrayLines = style.toStringArrayLines(
    TECH_FEED_KEYWORDS_VARIABLE_NAME,
    keywords.map((keyword) => keyword.word),
  )
  const header = [toComment(style, KEYWORDS_HEADER)]
  if (keywords.length === 0) {
    return {
      content: [...style.wrapFile([...header, ...arrayLines]), ''].join('\n'),
      keywordLines: [],
    }
  }

  // 배열을 여는 줄 다음부터, 카테고리 첫 키워드 앞마다 카테고리 주석을 끼워 넣는다.
  // 주석은 그 키워드 줄과 같은 들여쓰기로 쓴다
  const bodyLines: string[] = []
  const keywordLines: KeywordLine[] = []
  // 파일 앞에 붙는 줄(Vue의 <script setup>) + 머리 주석 + 배열을 여는 줄 다음이 1번째 본문 줄이다
  const lineNumberOffset = style.fileStartLines.length + header.length + 1
  let keywordIndex = 0
  groups.forEach((group) => {
    group.keywords.forEach((keyword, indexInGroup) => {
      const keywordLine = arrayLines[keywordIndex + 1]
      if (indexInGroup === 0) {
        const indent = keywordLine.match(/^\s*/)?.[0] ?? ''
        bodyLines.push(
          indent + toComment(style, toCategoryName(group.category, categories)),
        )
      }
      bodyLines.push(keywordLine)
      keywordLines.push({
        lineNumber: lineNumberOffset + bodyLines.length,
        keywordId: keyword.keywordId,
      })
      keywordIndex += 1
    })
  })

  const lines = [
    ...header,
    arrayLines[0],
    ...bodyLines,
    ...arrayLines.slice(keywords.length + 1),
  ]
  return {
    content: [...style.wrapFile(lines), ''].join('\n'),
    keywordLines,
  }
}

function toCategoryName(
  category: string,
  categories: NewsCategoryResponse[],
): string {
  return categories.find((item) => item.category === category)?.name ?? category
}

// 키워드 블록 하나에 보이는 글 수. 나머지는 변수 이름에 마우스를 올리면 뜨는 창에서 본다
export const TECH_FEED_BLOCK_SIZE = 5

// 마우스를 올리면 뜨는 창의 제목 줄에 보일 타입 이름 (const LLM: Article[] (6))
export const TECH_FEED_ARTICLE_TYPE_NAME = 'Article'

// 구독한 글 파일. 구독한 키워드마다 배열 하나, 배열마다 최신 5개, 배열 끝에 "더 보기" 주석 줄.
//   // 구독한 키워드 · LLM, Rust · 키워드마다 최신 5개
//   // 변수 이름에 마우스를 0.3초 올리거나 누르면 그 키워드의 글 전체가 보입니다
//
//   const LLM = [
//     { title, content?, link, discussion?, source, date },
//     ...
//     // ▸ LLM 글 7개 더 보기       ← 이 줄과 변수 이름 LLM이 마우스를 올리는 자리
//   ]
// 블록을 쓰는 모양과 마우스 자리 세기는 뉴스 구독한 기사 파일과 같이 쓰는 toKeywordBlocksFile이 맡는다.
// 여기서는 테크 피드의 주석 문구와 글 필드만 정한다
export function toTechFeedSubscribedFile(
  blocks: TechFeedSubscribedBlock[],
  style: NewsCodeStyle,
): KeywordBlocksFile {
  return toKeywordBlocksFile(blocks, style, {
    emptyComments: [
      '구독한 키워드가 없습니다',
      'subscription 폴더의 키워드 파일에서 줄 번호 옆을 눌러 키워드를 구독하세요',
    ],
    headerComments: [
      `구독한 키워드 · ${blocks.map((block) => block.word).join(', ')} · 키워드마다 최신 ${TECH_FEED_BLOCK_SIZE}개`,
      '변수 이름에 마우스를 0.3초 올리거나 누르면 그 키워드의 글 전체가 보입니다',
    ],
    emptyBlockComment: '구독한 키워드가 들어간 글이 아직 없습니다',
    // 블록에 글이 있으면 늘 "더 보기" 줄을 넣는다. 남은 글이 없으면 "전체 보기"
    toMoreText: (block) => {
      const rest = block.totalCount - block.articles.length
      return rest > 0
        ? `▸ ${block.word} 글 ${rest}개 더 보기`
        : `▸ ${block.word} 글 전체 보기`
    },
    toFields: toSubscribedArticleFields,
  })
}

// 구독한 글 하나. GeekNews 글은 GeekNews 파일처럼(content 있음), HN 글은 HN 파일처럼(discussion 있음) 보인다
export function toSubscribedArticleFields(
  article: TechFeedSubscribedArticle,
): ArticleField[] {
  const fields = [{ name: 'title', value: article.title }]
  if (article.content !== null) {
    fields.push({ name: 'content', value: article.content })
  }
  fields.push({ name: 'link', value: article.link })
  if (article.discussionLink !== null) {
    fields.push({ name: 'discussion', value: article.discussionLink })
  }
  fields.push(
    { name: 'source', value: article.source },
    { name: 'date', value: article.date },
  )
  return fields
}

// 마우스를 올리면 뜨는 창 안의 글 하나. 창은 { title, link, discussion?, content?, source, date } 순서로 보인다
// (파일과 순서가 다르다). link와 discussion은 창에서 눌러 새 탭으로 열 수 있다
export function toKeywordPopoverFields(
  article: TechFeedSubscribedArticle,
): ArticleField[] {
  const fields = [
    { name: 'title', value: article.title },
    { name: 'link', value: article.link },
  ]
  if (article.discussionLink !== null) {
    fields.push({ name: 'discussion', value: article.discussionLink })
  }
  if (article.content !== null) {
    fields.push({ name: 'content', value: article.content })
  }
  fields.push(
    { name: 'source', value: article.source },
    { name: 'date', value: article.date },
  )
  return fields
}
