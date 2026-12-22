import { AxiosError, type AxiosResponse } from 'axios'
import type { CursorResponse } from '../../api/cursorResponse'
import type { Keyword, KeywordGroup } from '../../api/news'
import type {
  TechFeedSubscribedArticle,
  TechFeedSubscribedBlock,
  TechFeedSubscriptions,
} from '../../api/techFeed'
import {
  SAMPLE_GEEKNEWS,
  SAMPLE_HACKER_NEWS_LATEST,
  SAMPLE_HACKER_NEWS_TOP,
} from './sampleTechFeed'

// 테크 피드 키워드 구독 API를 연결하기 전까지 쓰는 샘플 데이터.
// api/techFeed.ts가 서버 대신 이 파일의 함수를 부른다. 서버와 같은 모양으로 돌려준다.
// 구독 상태는 이 파일 안의 변수에만 있어서 새로고침하면 처음 상태로 돌아간다

// 한 번에 주는 글 수 (API 명세서 목록 공통 규칙)
const PAGE_SIZE = 20
// 구독할 수 있는 최대 개수 (서버 TechFeedSubscriptionService.LIMIT)
const SUBSCRIPTION_LIMIT = 10

// 카테고리마다 키워드. 서버 키워드 데이터의 일부를 흉내 낸 예시다.
// aliases: 서버의 키워드 별칭(keyword_alias)처럼, 영어 제목도 걸리게 하는 다른 표기 (화면에는 보이지 않는다)
const SAMPLE_KEYWORDS: (KeywordGroup & {
  keywords: (Keyword & { aliases: string[] })[]
})[] = [
  {
    category: 'AI',
    keywords: [
      { keywordId: 1, word: 'LLM', aliases: [] },
      { keywordId: 2, word: '에이전트', aliases: ['agent'] },
      { keywordId: 3, word: '오픈AI', aliases: ['OpenAI'] },
    ],
  },
  {
    category: 'DEV',
    keywords: [
      { keywordId: 11, word: 'Rust', aliases: [] },
      { keywordId: 12, word: 'Git', aliases: [] },
      { keywordId: 13, word: 'SQLite', aliases: [] },
      { keywordId: 14, word: 'PostgreSQL', aliases: [] },
      { keywordId: 15, word: '마이크로서비스', aliases: ['microservice'] },
      { keywordId: 16, word: '모놀리스', aliases: ['monolith'] },
      { keywordId: 17, word: '리눅스', aliases: ['Linux'] },
    ],
  },
  {
    category: 'SECURITY',
    keywords: [
      { keywordId: 21, word: '취약점', aliases: ['vulnerability', 'CVE'] },
      { keywordId: 22, word: '랜섬웨어', aliases: ['ransomware'] },
    ],
  },
  {
    category: 'STARTUP',
    keywords: [
      { keywordId: 31, word: '오픈소스', aliases: ['open source'] },
      { keywordId: 32, word: '번아웃', aliases: ['burnout'] },
    ],
  },
]

// 처음부터 구독해 둔 키워드 (LLM, Rust). 화면에서 브레이크포인트로 켜고 끌 수 있다
let subscribedKeywordIds: number[] = [1, 11]

export function getSampleTechFeedKeywordGroups(): KeywordGroup[] {
  // 화면에 aliases를 넘기지 않는다 (서버 응답에도 없다)
  return SAMPLE_KEYWORDS.map(({ category, keywords }) => ({
    category,
    keywords: keywords.map(({ keywordId, word }) => ({ keywordId, word })),
  }))
}

export function getSampleMyTechFeedSubscriptions(): TechFeedSubscriptions {
  return {
    limit: SUBSCRIPTION_LIMIT,
    subscriptions: subscribedKeywordIds.map((keywordId) => {
      const { word } = findSampleKeyword(keywordId)
      return { keywordId, word }
    }),
  }
}

// 서버처럼 이미 구독한 키워드면 그대로 돌려주고, 10개가 찼으면 409로 막는다.
// 화면은 실패를 toErrorMessage로 바꿔 알림에 띄우므로, 서버 실패 응답과 같은 모양(AxiosError)으로 던진다
export function subscribeSampleKeyword(word: string): Keyword {
  const keyword = SAMPLE_KEYWORDS.flatMap((category) => category.keywords).find(
    (candidate) => candidate.word === word,
  )
  if (keyword === undefined) {
    throw toSampleServerError(
      404,
      'KEYWORD_NOT_FOUND_EXCEPTION',
      '구독할 수 있는 키워드가 아닙니다.',
    )
  }
  if (!subscribedKeywordIds.includes(keyword.keywordId)) {
    if (subscribedKeywordIds.length >= SUBSCRIPTION_LIMIT) {
      throw toSampleServerError(
        409,
        'SUBSCRIPTION_LIMIT_EXCEEDED_EXCEPTION',
        '구독은 10개까지 할 수 있습니다.',
      )
    }
    subscribedKeywordIds = [...subscribedKeywordIds, keyword.keywordId]
  }
  return { keywordId: keyword.keywordId, word: keyword.word }
}

// 서버가 실패 응답(ErrorResponse)을 준 것과 같은 모양의 오류
function toSampleServerError(status: number, code: string, message: string) {
  const response = {
    status,
    data: { code, message },
  } as AxiosResponse
  return new AxiosError(message, String(status), undefined, undefined, response)
}

export function unsubscribeSampleKeyword(keywordId: number): void {
  subscribedKeywordIds = subscribedKeywordIds.filter((id) => id !== keywordId)
}

// 구독한 키워드 블록에 보이는 글 수 (BLOCK_SIZE, techFeedFiles.ts와 같은 값)
const BLOCK_SIZE = 5

// 구독한 키워드마다 그 키워드(또는 별칭)가 제목·요약에 들어간 글을 최신순으로 모아, 최신 5개와 전체 수를 준다
export function getSampleSubscribedBlocks(): TechFeedSubscribedBlock[] {
  return SAMPLE_KEYWORDS.flatMap((group) => group.keywords)
    .filter((keyword) => subscribedKeywordIds.includes(keyword.keywordId))
    .map((keyword) => {
      const articles = toKeywordArticles(keyword.keywordId)
      return {
        keywordId: keyword.keywordId,
        word: keyword.word,
        totalCount: articles.length,
        articles: articles.slice(0, BLOCK_SIZE),
      }
    })
}

// 한 키워드의 글 전체를 최신순으로 20개씩 준다.
// 샘플에서는 커서를 "몇 번째 글부터"인 숫자 글자로 쓴다 (화면은 커서를 해석하지 않는다)
export function getSampleKeywordArticlesPage(
  keywordId: number,
  cursor?: string,
): CursorResponse<TechFeedSubscribedArticle> {
  const articles = toKeywordArticles(keywordId)
  const start = cursor === undefined ? 0 : Number(cursor)
  const items = articles.slice(start, start + PAGE_SIZE)
  const end = start + items.length
  const hasNext = end < articles.length
  return { items, nextCursor: hasNext ? String(end) : null, hasNext }
}

// 키워드(또는 그 별칭)가 제목·요약에 들어간 글, 최신순. 영어는 대소문자를 가리지 않는다
function toKeywordArticles(keywordId: number): TechFeedSubscribedArticle[] {
  const keyword = findSampleKeyword(keywordId)
  const spellings = [keyword.word, ...keyword.aliases].map((spelling) =>
    spelling.toLowerCase(),
  )
  return toAllSampleArticles()
    .filter((article) => {
      const text = `${article.title} ${article.content ?? ''}`.toLowerCase()
      return spellings.some((spelling) => text.includes(spelling))
    })
    .sort((a, b) => b.date.localeCompare(a.date))
}

// GeekNews 글과 HN 글을 구독 글 모양으로 바꿔 한 목록에 모은다.
// HN 인기글과 최신글에 같은 글이 있을 수 있어 hnId로 한 번만 넣는다
function toAllSampleArticles(): TechFeedSubscribedArticle[] {
  const geekNews = SAMPLE_GEEKNEWS.map(
    (article): TechFeedSubscribedArticle => ({
      source: 'GeekNews',
      id: article.id,
      title: article.title,
      content: article.content,
      link: article.link,
      discussionLink: null,
      date: article.date,
    }),
  )
  const hackerNewsById = new Map(
    [...SAMPLE_HACKER_NEWS_TOP, ...SAMPLE_HACKER_NEWS_LATEST].map((item) => [
      item.hnId,
      item,
    ]),
  )
  const hackerNews = [...hackerNewsById.values()].map(
    (item): TechFeedSubscribedArticle => ({
      source: 'Hacker News',
      id: item.hnId,
      title: item.title,
      content: null,
      link: item.link,
      discussionLink: item.discussionLink,
      date: item.date,
    }),
  )
  return [...geekNews, ...hackerNews]
}

function findSampleKeyword(keywordId: number) {
  const keyword = SAMPLE_KEYWORDS.flatMap((category) => category.keywords).find(
    (candidate) => candidate.keywordId === keywordId,
  )
  if (keyword === undefined) {
    throw new Error(`KEYWORD_NOT_FOUND_EXCEPTION: ${keywordId}`)
  }
  return keyword
}
