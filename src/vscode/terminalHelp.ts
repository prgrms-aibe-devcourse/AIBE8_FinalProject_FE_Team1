import { getTextWidth, type CommandUsage } from './terminalCommand'

// help에서 한 덩어리로 보여 주는 명령어 묶음 (예: 파일, 뉴스, 기타)
export type UsageGroup = {
  name: string
  usage: CommandUsage[]
}

const BOLD = '\x1b[1m'
const DIM = '\x1b[2m'
const RESET = '\x1b[0m'

// 사용법과 설명 사이 최소 빈칸 수
const COLUMN_GAP = 2

// help: 묶음 제목 아래에 '사용법  설명'을 한 줄씩. 모든 묶음의 설명이 같은 칸에서 시작한다
export function getHelp(groups: UsageGroup[]): string[] {
  const allUsage = groups.flatMap((group) => group.usage)
  const syntaxWidth = Math.max(
    ...allUsage.map((usage) => getTextWidth(usage.syntax)),
  )
  return groups.flatMap((group, index) => [
    ...(index === 0 ? [] : ['']),
    `${BOLD}${group.name}${RESET}`,
    ...group.usage.map(
      (usage) =>
        `  ${padToWidth(usage.syntax, syntaxWidth + COLUMN_GAP)}${usage.description}`,
    ),
  ])
}

// help <명령어>: 첫 단어가 그 명령어인 사용법과 예시. 없으면 빈 배열
export function getCommandHelp(
  groups: UsageGroup[],
  commandName: string,
): string[] {
  const matches = groups
    .flatMap((group) => group.usage)
    .filter((usage) => usage.syntax.split(' ')[0] === commandName)
  if (matches.length === 0) {
    return []
  }
  const examples = matches.flatMap((usage) =>
    usage.example === undefined ? [] : [usage.example],
  )
  return [
    `${BOLD}사용법${RESET}`,
    ...matches.map(
      (usage) => `  ${usage.syntax}  ${DIM}${usage.description}${RESET}`,
    ),
    '',
    `${BOLD}예시${RESET}`,
    ...[...new Set(examples)].map((example) => `  ${example}`),
  ]
}

// 한글이 섞여도 칸이 맞게, 터미널 칸 수 기준으로 뒤에 빈칸을 채운다
function padToWidth(text: string, width: number): string {
  return text + ' '.repeat(Math.max(width - getTextWidth(text), 0))
}
