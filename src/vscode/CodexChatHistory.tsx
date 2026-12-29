import { useState } from 'react'
import { matchesChatTitle } from '../domains/chat/chatSearch'
import { CodexChatRow } from './CodexChatRow'
import { useCloseOnOutsideClick } from './useCloseOnOutsideClick'
import styles from './CodexChatHistory.module.css'

type CodexChatHistoryProps = {
  // 익명 전체 채팅의 제목. 실제로 있는 대화는 이것 하나뿐이다
  title: string
  // 마지막 메시지의 서버 시각. 아직 받지 못했거나 메시지가 없으면 undefined
  lastMessageAt: string | undefined
  // 대화를 누르면 부른다
  onOpenConversation: () => void
  onClose: () => void
}

// 시계 아이콘을 누르면 제목 줄 아래에 뜨는 대화 목록 (#296). 맨 위에 검색창이 있다
export function CodexChatHistory({
  title,
  lastMessageAt,
  onOpenConversation,
  onClose,
}: CodexChatHistoryProps) {
  // [React] useState: 검색창에 쓴 글자. 바뀔 때마다 아래 목록을 다시 고른다
  const [query, setQuery] = useState('')
  useCloseOnOutsideClick(onClose)

  return (
    <div
      className={styles.history}
      role="dialog"
      aria-label="Recent chats"
      // 목록 안을 누른 클릭이 window까지 올라가면 '밖을 누르면 닫기'가 실행되므로 여기서 멈춘다
      onClick={(event) => event.stopPropagation()}
    >
      {/* [React] autoFocus: 목록이 열리면 바로 검색어를 쓸 수 있게 커서를 둔다 */}
      <input
        className={styles.search}
        value={query}
        placeholder="Search recent chats"
        aria-label="Search recent chats"
        autoFocus
        onChange={(event) => setQuery(event.target.value)}
      />
      {/* [React] 조건 ? A : B: 검색어가 제목에 있으면 대화를, 없으면 안내 문구를 그린다 */}
      {matchesChatTitle(title, query) ? (
        <CodexChatRow
          title={title}
          lastMessageAt={lastMessageAt}
          hasArchiveIcon
          onSelect={() => {
            onOpenConversation()
            onClose()
          }}
        />
      ) : (
        <p className={styles.noResults}>No chats found</p>
      )}
    </div>
  )
}
