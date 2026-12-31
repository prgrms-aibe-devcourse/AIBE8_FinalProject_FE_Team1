import { toComment, type NewsCodeStyle } from './newsCodeStyles.ts'

// 키워드 파일(뉴스, 테크 피드)의 글을 줄마다 읽어 단어를 찾는 함수들 (#349).
// 사용자가 줄을 넣거나 지우면 줄 번호가 밀리므로, 점과 밑줄의 위치는 늘 지금 글을 다시 읽어서 정한다

// 구독할 수 있는 키워드 하나 (api/news.ts의 Keyword와 같은 모양)
export type KeywordWord = {
  keywordId: number
  word: string
}

// 단어가 적힌 줄 하나. lineNumber는 1부터 센다
export type KeywordLine = {
  lineNumber: number
  word: string
}

const CUSTOM_WORDS_TITLE = '내가 추가한 단어'
const CUSTOM_WORDS_VARIABLE_NAME = '내가_추가한_단어'

// 배열을 닫는 줄 (']', '];', ');')이나 괄호만 있는 줄
const BRACKETS_ONLY = /^[[\](){};]+$/

// 줄 맨 앞의 따옴표로 감싼 글. \" 처럼 역슬래시가 붙은 따옴표는 글의 일부로 본다
const LEADING_QUOTED_TEXT = /^(["'])(?:\\.|(?!\1)[^\\])*\1/

// 줄 끝 주석을 뺀 글. 주석 기호 앞에 공백이나 쉼표가 있을 때만 주석으로 본다 (C#은 단어다).
// 따옴표 안에 있는 주석 기호는 단어의 일부라서 찾지 않는다
function withoutTrailingComment(code: string, style: NewsCodeStyle): string {
  const quotedLength = code.match(LEADING_QUOTED_TEXT)?.[0].length ?? 0
  const commentIndex = code
    .slice(quotedLength)
    .search(new RegExp(`[\\s,]${style.commentPrefix}`))
  return commentIndex === -1 ? code : code.slice(0, quotedLength + commentIndex)
}

// 한 줄에 적힌 단어. "스레드", '스레드', 스레드를 모두 받고 끝의 쉼표와 주석은 뺀다.
// 주석, 빈 줄, 배열을 열고 닫는 줄, Vue의 <script> 줄이면 undefined
export function readKeywordWord(
  line: string,
  style: NewsCodeStyle,
): string | undefined {
  const code = withoutTrailingComment(line.trim(), style).replace(/[,\s]+$/, '')
  if (
    code.startsWith(style.commentPrefix) ||
    style.fileStartLines.includes(code) ||
    style.fileEndLines.includes(code) ||
    BRACKETS_ONLY.test(code)
  ) {
    return undefined
  }

  // 그룹 1은 따옴표, 그룹 2는 그 안의 글. \" 처럼 역슬래시가 붙은 따옴표는 글의 일부로 본다
  const quoted = code.match(/^(["'])((?:\\.|(?!\1)[^\\])*)\1$/)
  if (quoted) {
    return quoted[2].replace(/\\(.)/g, '$1').trim() || undefined
  }

  // 따옴표를 한쪽만 쓴 줄("스레드)도 단어로 읽는다. 따옴표째 보내면 서버에 따옴표가 든 단어가 생긴다
  const word = code.replace(/^["']|["']$/g, '').trim()
  // 등호가 있으면 배열을 여는 줄, 쉼표나 따옴표가 더 있으면 단어가 여러 개인 줄이다
  return word === '' || /[=",]/.test(word) ? undefined : word
}

// 글에서 단어가 적힌 줄을 모두 찾는다
export function toKeywordLines(
  text: string,
  style: NewsCodeStyle,
): KeywordLine[] {
  return text.split(/\r?\n/).flatMap((line, index) => {
    const word = readKeywordWord(line, style)
    return word === undefined ? [] : [{ lineNumber: index + 1, word }]
  })
}

// 점을 찍을 줄 번호. 단어의 키워드 id로 비교해서, 별칭을 쓴 줄(Anthropic)과 대표 단어 줄(앤트로픽)에 모두 찍힌다
export function toSubscribedLineNumbers(
  lines: KeywordLine[],
  keywordIdByWord: Map<string, number>,
  subscribedKeywordIds: Set<number>,
): number[] {
  return lines
    .filter(({ word }) => {
      const keywordId = keywordIdByWord.get(word)
      return keywordId !== undefined && subscribedKeywordIds.has(keywordId)
    })
    .map((line) => line.lineNumber)
}

// 키워드 파일을 떠날 때의 글과 구독 상태
type LeftKeywordFile = {
  text: string
  // 구독 목록이 글에 들어간 뒤 글에 있던 단어. 목록이 아직 안 왔으면 undefined
  trackedWords: Set<string> | undefined
  keywordIdByWord: Map<string, number>
  subscribedKeywordIds: Set<number>
}

// 키워드 파일을 떠날 때 해제할 구독: 글에 있던 단어 중 구독 중인데 이제 어느 줄에도 없는 것.
// 키워드 id로 비교하므로 줄을 옮겼거나, 별칭이나 같은 단어의 다른 줄이 남아 있으면 해제하지 않는다.
// 구독 중이어도 글에 보인 적이 없는 단어는 사용자가 지운 것이 아니므로 넣지 않는다
export function toDeletedSubscriptions(
  {
    text,
    trackedWords,
    keywordIdByWord,
    subscribedKeywordIds,
  }: LeftKeywordFile,
  style: NewsCodeStyle,
): KeywordWord[] {
  const writtenIds = new Set(
    toKeywordLines(text, style).map(({ word }) => keywordIdByWord.get(word)),
  )
  const deletedWordById = new Map<number, string>()
  for (const word of trackedWords ?? []) {
    const keywordId = keywordIdByWord.get(word)
    if (
      keywordId !== undefined &&
      subscribedKeywordIds.has(keywordId) &&
      !writtenIds.has(keywordId) &&
      !deletedWordById.has(keywordId)
    ) {
      deletedWordById.set(keywordId, word)
    }
  }
  return [...deletedWordById].map(([keywordId, word]) => ({ keywordId, word }))
}

// 파일 맨 아래 "내가 추가한 단어" 묶음의 줄들. 단어가 없으면 묶음도 없다
export function toCustomWordLines(
  customWords: KeywordWord[],
  style: NewsCodeStyle,
): string[] {
  if (customWords.length === 0) {
    return []
  }
  return [
    '',
    toComment(style, CUSTOM_WORDS_TITLE),
    ...style.toStringArrayLines(
      CUSTOM_WORDS_VARIABLE_NAME,
      customWords.map((keyword) => keyword.word),
    ),
  ]
}

// 이미 보이는 글(text) 맨 아래에 덧붙일 글. 글에 없는 단어만 넣고, 덧붙일 단어가 없으면 빈 글이다.
// 별칭으로 쓴 줄도 키워드 id가 같으면 이미 있는 단어로 본다
export function toMissingCustomWordsText(
  text: string,
  customWords: KeywordWord[],
  keywordIdByWord: Map<string, number>,
  style: NewsCodeStyle,
): string {
  const writtenIds = new Set(
    toKeywordLines(text, style).map(({ word }) => keywordIdByWord.get(word)),
  )
  const missingWords = customWords.filter(
    ({ keywordId }) => !writtenIds.has(keywordId),
  )
  if (missingWords.length === 0) {
    return ''
  }
  const separator = text === '' || text.endsWith('\n') ? '' : '\n'
  return separator + [...toCustomWordLines(missingWords, style), ''].join('\n')
}
