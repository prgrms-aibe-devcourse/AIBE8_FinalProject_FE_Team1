import { useState } from 'react'
import { formatPostTime } from '../domains/community/postTime'
import styles from './CodexChatRow.module.css'

type CodexChatRowProps = {
  title: string
  // 마지막 메시지의 서버 시각. 아직 받지 못했거나 메시지가 없으면 undefined
  lastMessageAt: string | undefined
  // true면 마우스를 올렸을 때 시간 자리에 보관 아이콘을 보여 준다
  hasArchiveIcon?: boolean
  onSelect: () => void
}

// 대화 목록의 한 줄 (#296). 왼쪽에 제목을, 오른쪽에 마지막 메시지가 온 뒤 지난 시간을 적는다
export function CodexChatRow({
  title,
  lastMessageAt,
  hasArchiveIcon = false,
  onSelect,
}: CodexChatRowProps) {
  // [React] useState(() => 값): 줄이 처음 그려질 때 한 번만 지금 시각을 담는다. 목록을 다시 열면 새로 잰다
  const [now] = useState(() => new Date())

  return (
    <button type="button" className={styles.row} onClick={onSelect}>
      <span className={styles.title}>{title}</span>
      {/* [React] 조건 && <태그>: 시각을 알 때만 그린다. 실제 Codex 창처럼 '3d ago'에서 ago를 뺀다 */}
      {lastMessageAt !== undefined && (
        <span className={styles.time}>
          {formatPostTime(lastMessageAt, now).replace(' ago', '')}
        </span>
      )}
      {/* 실제 Codex 창의 모양만 있어서 따로 누를 수 없다. 화면 낭독기에서는 숨긴다 */}
      {hasArchiveIcon && (
        <i
          className={`codicon codicon-archive ${styles.archive}`}
          aria-hidden="true"
        />
      )}
    </button>
  )
}
