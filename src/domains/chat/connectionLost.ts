const MAX_RETRY_FAILURES = 3

// 화면에 연결 끊김을 알릴 때인지 (#267, 서비스 정책 POL-CHAT-08).
// failedCount: 연결이 연속으로 끊기거나 실패한 횟수. 첫 번째는 끊긴 것 자체라서 다시 연결한 횟수에 넣지 않는다
export function isConnectionLost(failedCount: number): boolean {
  return failedCount - 1 >= MAX_RETRY_FAILURES
}
