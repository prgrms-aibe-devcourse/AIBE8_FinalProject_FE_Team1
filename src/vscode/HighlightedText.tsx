import styles from './HighlightedText.module.css'

type HighlightedTextProps = {
  text: string
  keyword: string
}

// 검색어 앞에 이 글자 수보다 많이 있으면 앞을 줄여 '…'로 보여 준다 (VSCode처럼 검색어가 잘리지 않게)
const MAX_TEXT_BEFORE_MATCH = 16

// VSCode 화면의 Search와 IntelliJ 화면의 Find 창이 같이 쓴다.
// 줄 글자에서 검색어 부분만 강조한다 (대소문자 구분 없이)
export function HighlightedText({
  text: lineText,
  keyword,
}: HighlightedTextProps) {
  const text = shortenBeforeMatch(lineText, keyword)
  const lowerText = text.toLowerCase()
  const lowerKeyword = keyword.toLowerCase()
  const parts: { text: string; isMatch: boolean }[] = []
  let start = 0
  let index = lowerText.indexOf(lowerKeyword)
  while (index !== -1) {
    parts.push({ text: text.slice(start, index), isMatch: false })
    parts.push({
      text: text.slice(index, index + keyword.length),
      isMatch: true,
    })
    start = index + keyword.length
    index = lowerText.indexOf(lowerKeyword, start)
  }
  parts.push({ text: text.slice(start), isMatch: false })

  return (
    <span className={styles.lineText}>
      {parts.map((part, partIndex) =>
        part.isMatch ? (
          <mark key={partIndex} className={styles.highlight}>
            {part.text}
          </mark>
        ) : (
          <span key={partIndex}>{part.text}</span>
        ),
      )}
    </span>
  )
}

// 'title: "[샘플] 오픈AI, 기업용 … 출시"' → '…기업용 에이전트 기능 정식 출시"'
function shortenBeforeMatch(text: string, keyword: string): string {
  const matchIndex = text.toLowerCase().indexOf(keyword.toLowerCase())
  if (matchIndex <= MAX_TEXT_BEFORE_MATCH) {
    return text
  }
  return `…${text.slice(matchIndex - MAX_TEXT_BEFORE_MATCH)}`
}
