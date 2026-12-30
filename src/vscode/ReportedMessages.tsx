import { useEffect, useState } from 'react'
import type { FriendChatMessage } from '../api/chat'
import { toErrorMessage } from '../api/client'
import { getReportedMessages, type Report } from '../api/report'
import { formatPostTime } from '../domains/community/postTime'
import styles from './ReportList.module.css'

type ReportedMessagesProps = {
  report: Report
  // 신고 목록을 받은 시각. 몇 분 전인지 계산할 때 쓴다
  receivedAt: Date | undefined
}

// 신고된 1:1 메시지와 앞뒤 대화 (#338). 관리자가 앞뒤 대화 보기를 누른 동안에만 그린다
export function ReportedMessages({
  report: { reportId, targetId },
  receivedAt,
}: ReportedMessagesProps) {
  const [messages, setMessages] = useState<FriendChatMessage[]>()
  const [errorMessage, setErrorMessage] = useState<string>()

  // [React] useEffect + [reportId]: 처음 그려진 뒤 한 번 받는다
  useEffect(() => {
    getReportedMessages(reportId)
      .then(setMessages)
      .catch((error: unknown) => setErrorMessage(toErrorMessage(error)))
  }, [reportId])

  if (errorMessage !== undefined) {
    return <p role="alert">{errorMessage}</p>
  }
  if (messages === undefined) {
    return <p>Loading...</p>
  }
  return (
    <ol className={styles.messages}>
      {messages.map((message) => (
        <li
          key={message.id}
          className={message.id === targetId ? styles.reported : undefined}
        >
          <span className={styles.sender}>
            {message.nickname ?? '탈퇴한 회원'}
            {receivedAt &&
              ` · ${formatPostTime(message.createdAt, receivedAt)}`}
            {message.id === targetId && ' · 신고된 메시지'}
          </span>
          {message.content}
        </li>
      ))}
    </ol>
  )
}
