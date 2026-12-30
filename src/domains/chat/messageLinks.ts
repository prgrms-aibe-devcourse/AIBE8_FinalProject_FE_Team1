export type MessagePart = {
  text: string
  isLink: boolean
}

// 영문과 숫자와 기호까지만 주소로 본다. "https://a.com을"처럼 붙여 쓴 한글은 주소가 아니다
const URL_PATTERN = /https?:\/\/[!-~]+/gi

// 메시지를 글과 주소로 나눈다 (#369). http와 https 주소만 링크로 만든다
export function splitLinks(content: string): MessagePart[] {
  const parts: MessagePart[] = []
  let end = 0
  for (const match of content.matchAll(URL_PATTERN)) {
    const url = trimUrlEnd(match[0])
    if (!URL.canParse(url)) {
      continue
    }
    if (match.index > end) {
      parts.push({ text: content.slice(end, match.index), isLink: false })
    }
    parts.push({ text: url, isLink: true })
    end = match.index + url.length
  }
  if (end < content.length) {
    parts.push({ text: content.slice(end), isLink: false })
  }
  return parts
}

// 주소 뒤에 붙은 문장 부호를 뺀다. "/wiki/Java_(language)"처럼 주소 안에서 연 괄호는 남긴다
function trimUrlEnd(url: string): string {
  let trimmed = url.split(/[<>"]/)[0]
  while (
    /[.,!?;:'*~\]}]$/.test(trimmed) ||
    (trimmed.endsWith(')') &&
      trimmed.split(')').length > trimmed.split('(').length)
  ) {
    trimmed = trimmed.slice(0, -1)
  }
  return trimmed
}
