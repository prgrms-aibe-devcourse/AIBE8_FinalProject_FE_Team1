// 맨 아래에서 이만큼(px) 떨어진 곳까지는 맨 아래를 보고 있다고 여긴다
const BOTTOM_MARGIN = 40

// 스크롤되는 영역의 맨 아래를 보고 있으면 true. Codex 탭과 Claude Code 탭이 같이 쓴다
export function isAtBottom({
  scrollHeight,
  scrollTop,
  clientHeight,
}: HTMLElement): boolean {
  return scrollHeight - scrollTop - clientHeight <= BOTTOM_MARGIN
}
