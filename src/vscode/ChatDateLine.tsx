import styles from './ChatDateLine.module.css'

type ChatDateLineProps = {
  // 날짜 글 (예: Dec 26). 날짜가 바뀌지 않는 자리면 undefined
  text: string | undefined
}

// 채팅에서 날짜가 바뀌는 자리의 한 줄. 날짜 양옆에 물결선이 있다.
// p로 그리면 채팅 화면의 p 여백 규칙이 이 줄의 여백을 덮어쓰므로 div로 그린다
export function ChatDateLine({ text }: ChatDateLineProps) {
  // [React] null을 돌려주면 아무것도 그리지 않는다
  return text === undefined ? null : <div className={styles.line}>{text}</div>
}
