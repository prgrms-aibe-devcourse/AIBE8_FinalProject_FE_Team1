// 마크다운 글을 화면에 그릴 덩어리(블록)로 나눈다 (#201).
// Welcome.md 도움말이 쓰는 문법만 알아듣는다: 제목(# ## ###), 목록(- 1.), 인용(>), 표(| |), 폴더 구조(```tree), 문단.
// 한 줄 안의 꾸밈(굵게·코드·링크)은 parseInline이 나눈다. 그리는 일은 MarkdownPreview.tsx가 한다

// 한 줄 안의 조각. 예) '**Z 키**를 누르세요' → [{ bold: 'Z 키' }, { text: '를 누르세요' }]
export type InlinePart =
  | { kind: 'text'; text: string }
  | { kind: 'bold'; text: string }
  | { kind: 'code'; text: string }
  | { kind: 'link'; text: string; href: string }

export type MarkdownBlock =
  | { kind: 'heading'; level: 1 | 2 | 3; text: string }
  | { kind: 'paragraph'; text: string }
  | { kind: 'quote'; lines: string[] }
  | { kind: 'list'; isOrdered: boolean; items: string[] }
  | { kind: 'table'; header: string[]; rows: string[][] }
  | { kind: 'tree'; rootPath: string; rows: TreeRow[] }

// 폴더 구조 블록의 한 줄. '이름 | 설명'으로 적고, 앞의 빈칸 2개가 폴더 한 단계다. 이름이 '/'로 끝나면 폴더다
//   ```tree src/
//   news/ | **뉴스**
//     [ai.tsx](open:src/news/ai.tsx) | AI 소식
//   ```
export type TreeRow = { depth: number; name: string; description: string }

const HEADING = /^(#{1,3}) (.*)$/
// 목록 한 줄의 앞 표시 ('- ', '1. ')
const UNORDERED_ITEM = /^- /
const ORDERED_ITEM = /^\d+\. /
// 폴더 구조 블록의 시작 줄(뒤에 맨 위 폴더 경로)과 끝 줄
const TREE_START = /^```tree (.*)$/
const TREE_END = '```'
const TREE_INDENT_SIZE = 2

export function parseMarkdown(markdown: string): MarkdownBlock[] {
  const lines = markdown.split('\n')
  const blocks: MarkdownBlock[] = []
  let index = 0

  // 조건에 맞는 줄이 이어지는 동안 모은다 (목록·인용·표·문단은 여러 줄이 한 덩어리)
  const takeWhile = (isPartOf: (line: string) => boolean) => {
    const taken: string[] = []
    while (index < lines.length && isPartOf(lines[index])) {
      taken.push(lines[index])
      index++
    }
    return taken
  }

  while (index < lines.length) {
    const line = lines[index]

    if (line.trim() === '') {
      index++
      continue
    }

    const heading = HEADING.exec(line)
    if (heading) {
      blocks.push({
        kind: 'heading',
        level: heading[1].length as 1 | 2 | 3,
        text: heading[2],
      })
      index++
      continue
    }

    const treeStart = TREE_START.exec(line)
    if (treeStart) {
      index++
      const rowLines = takeWhile((rowLine) => rowLine !== TREE_END)
      // 끝 줄(```)을 건너뛴다
      index++
      blocks.push({
        kind: 'tree',
        rootPath: treeStart[1],
        rows: rowLines.map(toTreeRow),
      })
      continue
    }

    if (line.startsWith('>')) {
      const quoteLines = takeWhile((quoteLine) => quoteLine.startsWith('>'))
      blocks.push({
        kind: 'quote',
        lines: quoteLines.map((quoteLine) => quoteLine.replace(/^> ?/, '')),
      })
      continue
    }

    if (UNORDERED_ITEM.test(line) || ORDERED_ITEM.test(line)) {
      const isOrdered = ORDERED_ITEM.test(line)
      const itemPattern = isOrdered ? ORDERED_ITEM : UNORDERED_ITEM
      const itemLines = takeWhile((itemLine) => itemPattern.test(itemLine))
      blocks.push({
        kind: 'list',
        isOrdered,
        items: itemLines.map((itemLine) => itemLine.replace(itemPattern, '')),
      })
      continue
    }

    if (line.startsWith('|')) {
      // 둘째 줄(| --- | --- |)은 머리 줄과 내용을 나누는 표시라 그리지 않는다
      const [headerLine, , ...rowLines] = takeWhile((tableLine) =>
        tableLine.startsWith('|'),
      )
      blocks.push({
        kind: 'table',
        header: toTableCells(headerLine),
        rows: rowLines.map(toTableCells),
      })
      continue
    }

    // 빈 줄이나 다른 블록이 시작되기 전까지가 한 문단이다
    const paragraphLines = takeWhile(
      (paragraphLine) =>
        paragraphLine.trim() !== '' && !startsOtherBlock(paragraphLine),
    )
    blocks.push({ kind: 'paragraph', text: paragraphLines.join(' ') })
  }

  return blocks
}

function startsOtherBlock(line: string): boolean {
  return (
    line.startsWith('>') ||
    line.startsWith('|') ||
    HEADING.test(line) ||
    TREE_START.test(line) ||
    UNORDERED_ITEM.test(line) ||
    ORDERED_ITEM.test(line)
  )
}

// '  subscription/ | 키워드 구독' → { depth: 1, name: 'subscription/', description: '키워드 구독' }
function toTreeRow(line: string): TreeRow {
  const indentLength = line.length - line.trimStart().length
  const [name, description = ''] = line.split('|').map((cell) => cell.trim())
  return { depth: indentLength / TREE_INDENT_SIZE, name, description }
}

// '| 입력 | 하는 일 |' → ['입력', '하는 일']
function toTableCells(line: string): string[] {
  return line
    .slice(1, line.endsWith('|') ? -1 : undefined)
    .split('|')
    .map((cell) => cell.trim())
}

// **굵게**, `코드`, [글자](주소)를 찾는다. 나머지는 그냥 글자다
const INLINE_PATTERN = /\*\*(.+?)\*\*|`(.+?)`|\[(.+?)\]\((.+?)\)/g

export function parseInline(text: string): InlinePart[] {
  const parts: InlinePart[] = []
  let lastIndex = 0

  for (const match of text.matchAll(INLINE_PATTERN)) {
    if (match.index > lastIndex) {
      parts.push({ kind: 'text', text: text.slice(lastIndex, match.index) })
    }
    const [, bold, code, linkText, href] = match
    if (bold !== undefined) {
      parts.push({ kind: 'bold', text: bold })
    } else if (code !== undefined) {
      parts.push({ kind: 'code', text: code })
    } else {
      parts.push({ kind: 'link', text: linkText, href })
    }
    lastIndex = match.index + match[0].length
  }

  if (lastIndex < text.length) {
    parts.push({ kind: 'text', text: text.slice(lastIndex) })
  }
  return parts
}
