import {
  toComment,
  type ArticleField,
  type NewsCodeStyle,
} from './newsCodeStyles.ts'

// 구독한 키워드마다 배열 하나(블록)로 나눠 보여 주는 파일 (테크 피드 구독한 글 파일 #185, 뉴스 구독한 기사 파일).
// 블록마다 최신 글 몇 개와 "더 보기" 주석 줄이 있고, 배열 변수 이름과 "더 보기" 줄에 마우스를 올리면
// 그 키워드의 글 전체를 보여 주는 창이 뜬다. 여기서는 블록을 쓰는 모양과 마우스를 올릴 자리만 정하고,
// 글의 필드와 주석 문구는 각 도메인이 넘긴다

// 구독한 키워드 하나의 블록: 최신 글 몇 개 + 전체 글 수. Article은 도메인마다 다른 글 타입
export type KeywordBlock<Article> = {
  keywordId: number
  word: string
  // 이 키워드가 들어간 글 전체 수
  totalCount: number
  // 블록에 보일 최신 글
  articles: Article[]
}

// 줄 번호(1부터)와 그 줄의 글자 범위 [startColumn, endColumn) (Monaco처럼 1부터 센다)
export type KeywordSpot = {
  keywordId: number
  word: string
  lineNumber: number
  startColumn: number
  endColumn: number
}

// 키워드 블록 파일 하나
// - content: 에디터와 터미널 cat에 보일 글
// - keywordSpots: 키워드마다 마우스를 올리거나 누를 수 있는 자리 (배열 변수 이름, "더 보기" 줄).
//   에디터가 이 자리에 마우스를 0.3초 올리거나 누르면 그 키워드의 글 전체를 보여 주는 창을 띄운다
export type KeywordBlocksFile = {
  content: string
  keywordSpots: KeywordSpot[]
}

// 도메인이 정하는 내용. 주석 문구는 주석 기호 없이 넘긴다 (파일 언어에 맞는 기호를 여기서 붙인다)
export type KeywordBlocksFileOptions<Article> = {
  // 블록이 하나도 없을 때(구독한 키워드가 없을 때) 파일에 보일 주석 줄들
  emptyComments: string[]
  // 블록이 있을 때 파일 맨 위에 보일 주석 줄들
  headerComments: string[]
  // 글이 하나도 없는 블록의 빈 배열 아래에 보일 주석
  emptyBlockComment: string
  // 블록의 "더 보기" 주석 문구. undefined를 돌려주면 그 블록에는 "더 보기" 줄을 넣지 않는다
  toMoreText: (block: KeywordBlock<Article>) => string | undefined
  // 글 하나를 배열 칸의 필드 목록으로 바꾼다 (필드 순서도 이 함수가 정한다)
  toFields: (article: Article) => ArticleField[]
}

// 키워드마다 배열 하나, 배열마다 블록의 글, 배열 끝에 "더 보기" 주석 줄.
//   // (headerComments)
//
//   const LLM = [
//     { ...toFields(글) },
//     ...
//     // ▸ LLM 글 7개 더 보기       ← 이 줄과 변수 이름 LLM이 마우스를 올리는 자리
//   ]
// 글을 쓴 자리에서 위치를 같이 세야 테마(TS, Java, Python, Vue)마다 줄 모양이 달라도 자리가 어긋나지 않는다
export function toKeywordBlocksFile<Article>(
  blocks: KeywordBlock<Article>[],
  style: NewsCodeStyle,
  options: KeywordBlocksFileOptions<Article>,
): KeywordBlocksFile {
  if (blocks.length === 0) {
    const lines = options.emptyComments.map((text) => toComment(style, text))
    return {
      content: [...style.wrapFile(lines), ''].join('\n'),
      keywordSpots: [],
    }
  }

  const lines = options.headerComments.map((text) => toComment(style, text))
  const keywordSpots: KeywordSpot[] = []
  // 파일 앞에 붙는 줄(Vue의 <script setup>)만큼 실제 줄 번호가 밀린다
  const lineNumberOffset = style.fileStartLines.length
  // 배열을 여는 줄에서 변수 이름이 시작하는 자리. 이름을 비운 줄에서 등호 앞의 길이로 잰다.
  // 단어로 찾으면 on이 const 안의 글자에 걸린다
  const variableIndex = style.toArrayLines('', [])[0].indexOf(' = ')

  blocks.forEach((block) => {
    lines.push('')
    const arrayLines = style.toArrayLines(
      block.word,
      block.articles.map(options.toFields),
    )
    // 배열을 여는 줄(첫 줄)의 변수 이름 자리
    keywordSpots.push({
      keywordId: block.keywordId,
      word: block.word,
      lineNumber: lineNumberOffset + lines.length + 1,
      startColumn: variableIndex + 1,
      endColumn: variableIndex + 1 + block.word.length,
    })

    if (block.articles.length === 0) {
      lines.push(...arrayLines)
      lines.push(toComment(style, options.emptyBlockComment))
      return
    }

    const moreText = options.toMoreText(block)
    if (moreText === undefined) {
      lines.push(...arrayLines)
      return
    }
    // 배열을 닫는 줄(마지막 줄) 앞에 "더 보기" 주석을 글과 같은 들여쓰기로 넣는다
    const closingLine = arrayLines[arrayLines.length - 1]
    const indent = arrayLines[arrayLines.length - 2].match(/^\s*/)?.[0] ?? ''
    const moreLine = indent + toComment(style, moreText)
    lines.push(...arrayLines.slice(0, -1))
    lines.push(moreLine)
    keywordSpots.push({
      keywordId: block.keywordId,
      word: block.word,
      lineNumber: lineNumberOffset + lines.length,
      startColumn: indent.length + 1,
      endColumn: moreLine.length + 1,
    })
    lines.push(closingLine)
  })

  return {
    content: [...style.wrapFile(lines), ''].join('\n'),
    keywordSpots,
  }
}
