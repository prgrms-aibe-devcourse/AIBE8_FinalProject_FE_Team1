import type { KeywordGroup, NewsCategoryResponse } from '../../api/news'
import { toComment, type NewsCodeStyle } from '../../shared/newsCodeStyles'

// 키워드 파일(subscription/keywords) 하나 (KEYWORD-04, #177)
// - content: 에디터와 터미널 cat에 보일 글
// - keywordLines: 키워드가 있는 줄의 줄 번호(1부터)와 그 키워드 id. 이 줄들만 브레이크포인트로 구독할 수 있다
export type KeywordFile = {
  content: string
  keywordLines: KeywordLine[]
}

export type KeywordLine = {
  lineNumber: number
  keywordId: number
}

const HEADER = '구독할 수 있는 키워드 — 줄 번호 옆을 누르면 구독 (최대 10개)'

// 카테고리별 키워드를 테마 언어 모양의 배열로 쓴다. 위장 코드 없이 처음부터 이 목록이 보인다.
//   // 구독할 수 있는 키워드 — ...
//
//   // AI
//   const AI_KEYWORDS = [
//     "GPT",          ← 이 줄 번호와 GPT의 keywordId를 keywordLines에 같이 넣는다
//   ]
// 줄 번호를 글과 같은 곳에서 함께 만든다. 테마마다 배열 모양(Java는 List.of, Vue는 <script> 한 줄 더)이 달라도
// 글을 쓴 그 자리에서 번호를 세므로 점 찍힌 줄과 키워드가 어긋나지 않는다
// categories: 카테고리 이름(예: 개발/기술)을 주석에 쓰려고 받는다. 못 찾으면 카테고리 값(예: DEV)을 쓴다
export function toKeywordFile(
  groups: KeywordGroup[],
  categories: NewsCategoryResponse[],
  style: NewsCodeStyle,
): KeywordFile {
  const lines = [toComment(style, HEADER)]
  const keywordLines: KeywordLine[] = []
  // 파일 앞에 붙는 줄(Vue의 <script setup>)만큼 실제 줄 번호가 밀린다
  const lineNumberOffset = style.fileStartLines.length + 1

  groups.forEach((group) => {
    lines.push('', toComment(style, toCategoryName(group.category, categories)))
    const arrayLines = style.toStringArrayLines(
      `${group.category}_KEYWORDS`,
      group.keywords.map((keyword) => keyword.word),
    )
    // toStringArrayLines는 keywords[i]를 arrayLines[i + 1]에 둔다 (newsCodeStyles.ts)
    group.keywords.forEach((keyword, index) => {
      keywordLines.push({
        lineNumber: lineNumberOffset + lines.length + index + 1,
        keywordId: keyword.keywordId,
      })
    })
    lines.push(...arrayLines)
  })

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
