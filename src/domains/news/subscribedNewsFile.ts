import type { SubscribedNewsBlock } from '../../api/news'
import {
  toKeywordBlocksFile,
  type KeywordBlocksFile,
} from '../../shared/keywordBlocksFile'
import { toComment, type NewsCodeStyle } from '../../shared/newsCodeStyles'
import { toArticleFields } from './toNewsFileContent'

// 구독한 키워드 기사 파일은 뉴스 폴더 안 subscription 폴더에 하나 있다 (KEYWORD-05, #173).
// 파일 경로는 폴더 구조 테마마다 달라서 vscode/workspaceLayout.ts가 정한다

// 구독한 키워드가 없을 때 경로 표시줄(src > news > subscription > subscribed.tsx > subscribedNews)에 보일 배열 이름.
// 키워드 블록이 있으면 첫 블록의 키워드가 보인다
export const SUBSCRIBED_NEWS_VARIABLE_NAME = 'subscribedNews'

// 키워드 블록 하나에 보이는 기사 수 (서버가 키워드마다 최신 5개를 준다, BE #296).
// 나머지는 변수 이름에 마우스를 올리면 뜨는 창에서 본다
export const SUBSCRIBED_NEWS_BLOCK_SIZE = 5

// 마우스를 올리면 뜨는 창의 제목 줄에 보일 타입 이름 (const AI: Article[] (12))
export const SUBSCRIBED_NEWS_ARTICLE_TYPE_NAME = 'Article'

// NewsData.io 약관과 서비스 정책 NEWS-P08의 출처 표시. 파일 맨 위와 창 제목 줄 아래에 보인다
export const NEWS_DATA_ATTRIBUTION =
  'Powered by NewsData.io API — https://newsdata.io'

// 화면이 들고 있는 구독한 키워드 기사.
// - signedOut: 비로그인이라 불러오지 않았다 (파일에는 안내 주석만 보인다)
// - loaded: 구독한 키워드마다 최신 5개와 전체 수 (구독한 순서). 구독이 없으면 빈 목록
export type SubscribedNews =
  { status: 'signedOut' } | { status: 'loaded'; blocks: SubscribedNewsBlock[] }

// 구독한 키워드 기사를 에디터에 열 파일로 바꾼다. 키워드마다 배열 하나, 배열마다 최신 5개.
//   // 구독한 키워드 기사 · AI, 반도체 · 키워드마다 최신 5개
//   // Powered by NewsData.io API — https://newsdata.io
//   // 변수 이름에 마우스를 0.3초 올리거나 누르면 그 키워드의 기사 전체가 보입니다
//
//   const AI = [
//     { title, content, link, source, date },   ← 필드는 카테고리 파일과 같다 (toArticleFields)
//     ...
//     // ▸ AI 기사 7개 더 보기      ← 이 줄과 변수 이름 AI가 마우스를 올리는 자리 (5개 이하면 이 줄이 없다)
//   ]
// 블록을 쓰는 모양과 마우스 자리 세기는 테크 피드 구독한 글 파일과 같은 toKeywordBlocksFile이 맡는다.
// style: 파일 언어(.tsx·.java·.py …)에 맞는 배열 모양 (#157). 위 예시는 JS 모양이다
export function toSubscribedNewsFile(
  subscribedNews: SubscribedNews,
  style: NewsCodeStyle,
): KeywordBlocksFile {
  if (subscribedNews.status === 'signedOut') {
    const lines = [
      toComment(style, '로그인하면 구독한 키워드의 기사가 보입니다'),
    ]
    return {
      content: [...style.wrapFile(lines), ''].join('\n'),
      keywordSpots: [],
    }
  }

  const { blocks } = subscribedNews
  return toKeywordBlocksFile(blocks, style, {
    emptyComments: [
      '구독한 키워드가 없습니다',
      'subscription 폴더의 키워드 파일에서 줄 번호 옆을 눌러 키워드를 구독하세요',
    ],
    headerComments: [
      `구독한 키워드 기사 · ${blocks.map((block) => block.word).join(', ')} · 키워드마다 최신 ${SUBSCRIBED_NEWS_BLOCK_SIZE}개`,
      // 이 파일에는 NewsData.io 기사가 섞이는데 블록 구분이 없어 어느 기사인지 알 수 없다.
      // 그래서 NewsData.io 약관과 서비스 정책 NEWS-P08의 출처 표시를 항상 맨 위에 둔다
      NEWS_DATA_ATTRIBUTION,
      '변수 이름에 마우스를 0.3초 올리거나 누르면 그 키워드의 기사 전체가 보입니다',
    ],
    emptyBlockComment: '구독한 키워드에 걸린 기사가 아직 없습니다',
    // 블록에 보이는 5개를 뺀 나머지 수. 5개 이하면 더 볼 기사가 없어 "더 보기" 줄을 넣지 않는다
    toMoreText: (block) => {
      const rest = block.totalCount - SUBSCRIBED_NEWS_BLOCK_SIZE
      return rest > 0 ? `▸ ${block.word} 기사 ${rest}개 더 보기` : undefined
    },
    toFields: toArticleFields,
  })
}
