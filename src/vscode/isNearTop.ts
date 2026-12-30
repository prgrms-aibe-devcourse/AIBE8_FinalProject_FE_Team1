// 맨 위에서 이만큼(px) 떨어진 곳까지 올라오면 이전 메시지를 불러온다
const TOP_MARGIN = 200

// 스크롤되는 영역의 맨 위에 가까우면 true. Codex 탭과 Claude Code 탭이 같이 쓴다
export function isNearTop({ scrollTop }: HTMLElement): boolean {
  return scrollTop <= TOP_MARGIN
}
