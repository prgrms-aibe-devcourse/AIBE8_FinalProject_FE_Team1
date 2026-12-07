// 무한 스크롤 목록 응답의 공통 모양 (노션 API 명세서 「목록 공통 규칙: CursorResponse」)
// - items: 이번 페이지 목록
// - nextCursor: 다음 페이지를 어디부터 읽을지. 화면은 해석하지 않고 다음 요청의 cursor에 그대로 넣는다
// - hasNext: false면 더 부르지 않는다
export type CursorResponse<T> = {
  items: T[]
  nextCursor: string | null
  hasNext: boolean
}
