// 서버가 받지 못해 화면에만 있는 메시지 (#265)
export type FailedMessage = {
  // 화면에서 구분하려고 만든 값. 서버의 메시지 id가 아니다
  key: string
  content: string
  // 실패 표시에 적을 문장
  reason: string
}
