import type {
  Keyword,
  KeywordGroup,
  NewsCategoryResponse,
} from '../../api/news'
import { toCustomWordLines } from '../../shared/keywordLines.ts'
import { toComment, type NewsCodeStyle } from '../../shared/newsCodeStyles.ts'

const HEADERS = [
  '구독할 수 있는 키워드 — 줄 번호 옆을 누르면 구독 (최대 10개)',
  '목록에 없는 단어도 새 줄에 직접 써서 구독할 수 있습니다',
]

// 키워드 파일(subscription/keywords)의 글 (KEYWORD-04, #177). 에디터에 처음 보일 글이고 터미널 cat도 이 글을 찍는다.
// 카테고리별 키워드를 테마 언어 모양의 배열로 쓴다. 위장 코드 없이 처음부터 이 목록이 보인다.
//   // 구독할 수 있는 키워드 — ...
//
//   // AI
//   const AI_KEYWORDS = [
//     "GPT",
//   ]
//
//   // 내가 추가한 단어        ← 기본 목록에 없는 단어를 구독했을 때만 (#349)
//   const 내가_추가한_단어 = [
//     "스레드",
//   ]
// 구독 점은 이 글에 없다. 에디터가 줄마다 단어를 읽어 찍는다 (shared/keywordLines.ts)
// categories: 카테고리 이름(예: 개발/기술)을 주석에 쓰려고 받는다. 못 찾으면 카테고리 값(예: DEV)을 쓴다
export function toKeywordFile(
  groups: KeywordGroup[],
  categories: NewsCategoryResponse[],
  customWords: Keyword[],
  style: NewsCodeStyle,
): string {
  const lines = [
    ...HEADERS.map((header) => toComment(style, header)),
    ...groups.flatMap((group) => [
      '',
      toComment(style, toCategoryName(group.category, categories)),
      ...style.toStringArrayLines(
        `${group.category}_KEYWORDS`,
        group.keywords.map((keyword) => keyword.word),
      ),
    ]),
    ...toCustomWordLines(customWords, style),
  ]
  return [...style.wrapFile(lines), ''].join('\n')
}

function toCategoryName(
  category: string,
  categories: NewsCategoryResponse[],
): string {
  return categories.find((item) => item.category === category)?.name ?? category
}
