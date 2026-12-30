import { useState } from 'react'
import { toErrorMessage } from '../api/client'
import {
  getPendingReports,
  handleReport,
  type Report,
  type ReportTargetType,
} from '../api/report'
import { formatPostTime } from '../domains/community/postTime'
import {
  REPORT_REASON_LABELS,
  SANCTION_LABELS,
} from '../domains/community/reportText'
import { useCursorList } from '../domains/community/useCursorList'
import { ConfirmDialog } from './ConfirmDialog'
import { PostImages } from './PostImages'
import { ReportedMessages } from './ReportedMessages'
import styles from './CommunityView.module.css'
import reportStyles from './ReportList.module.css'

const TARGET_LABELS: Record<ReportTargetType, string> = {
  POST: 'Issue',
  COMMENT: 'Comment',
  CHAT_MESSAGE: 'Public Chat',
  CHAT_ROOM_MESSAGE: 'Direct Message',
}

type ReportListProps = {
  reloadCount: number
  // 신고를 처리해 글이 가려지거나 다시 보이게 됐을 때
  onHandled: () => void
  onError: (message: string) => void
}

// 관리자가 보는 신고 목록 (#320). 먼저 신고된 것부터 보이고, 하나씩 승인하거나 기각한다
export function ReportList({
  reloadCount,
  onHandled,
  onError,
}: ReportListProps) {
  const {
    items: reports,
    hasNext,
    errorMessage,
    receivedAt,
    isLoadingMore,
    loadMore,
    changeItems,
  } = useCursorList(getPendingReports, String(reloadCount))
  // [React] useState: 승인할지 묻고 있는 신고와 기각을 보내는 중인 신고 번호. 없으면 undefined
  const [accepting, setAccepting] = useState<Report>()
  const [rejectingId, setRejectingId] = useState<number>()
  // 앞뒤 대화를 펼친 1:1 신고 번호. 없으면 undefined
  const [openedId, setOpenedId] = useState<number>()

  // 처리한 신고를 목록에서 바로 빼서 다시 받는 동안 또 누르지 못하게 한다. 실패하면 에러를 던진다
  const handle = async (reportId: number, accepted: boolean) => {
    await handleReport(reportId, accepted)
    changeItems((items) => items.filter((item) => item.reportId !== reportId))
    onHandled()
  }

  const reject = async (reportId: number) => {
    setRejectingId(reportId)
    try {
      await handle(reportId, false)
    } catch (error) {
      onError(toErrorMessage(error))
    } finally {
      setRejectingId(undefined)
    }
  }

  return (
    <>
      <h1 className={styles.formTitle}>Reports</h1>
      {reports === undefined && <p className={styles.message}>Loading...</p>}
      {reports?.length === 0 && !hasNext && errorMessage === undefined && (
        <p className={styles.message}>처리할 신고가 없습니다.</p>
      )}
      {/* [React] map: 신고된 글·댓글·메시지마다 상자 하나씩 그린다 */}
      {reports?.map((report) => (
        <article key={report.reportId} className={reportStyles.report}>
          <header className={reportStyles.header}>
            <strong>
              {TARGET_LABELS[report.targetType]} #{report.targetId}
            </strong>
            <span>
              {report.author.nickname} · 신고 {report.reportCount}건 (
              {report.reasons
                .map((reason) => REPORT_REASON_LABELS[reason])
                .join(', ')}
              ) {receivedAt && formatPostTime(report.createdAt, receivedAt)}
            </span>
          </header>
          {report.title && (
            <h2 className={reportStyles.title}>{report.title}</h2>
          )}
          <p className={reportStyles.content}>{report.content}</p>
          {report.images.length > 0 && <PostImages images={report.images} />}
          {openedId === report.reportId && (
            <ReportedMessages report={report} receivedAt={receivedAt} />
          )}
          <div className={reportStyles.buttons}>
            {report.targetType === 'CHAT_ROOM_MESSAGE' && (
              <button
                type="button"
                className={styles.button}
                aria-expanded={openedId === report.reportId}
                onClick={() =>
                  setOpenedId(
                    openedId === report.reportId ? undefined : report.reportId,
                  )
                }
              >
                앞뒤 대화 {openedId === report.reportId ? '접기' : '보기'}
              </button>
            )}
            <button
              type="button"
              className={styles.button}
              disabled={rejectingId !== undefined}
              onClick={() => void reject(report.reportId)}
            >
              기각
            </button>
            <button
              type="button"
              className={styles.primaryButton}
              disabled={rejectingId !== undefined}
              onClick={() => setAccepting(report)}
            >
              승인
            </button>
          </div>
        </article>
      ))}
      {errorMessage && (
        <p className={styles.message} role="alert">
          {errorMessage}
        </p>
      )}
      {hasNext && (
        <div className={styles.loadMore}>
          <button
            type="button"
            className={styles.button}
            disabled={isLoadingMore}
            onClick={() => void loadMore()}
          >
            {isLoadingMore ? 'Loading...' : 'Load more'}
          </button>
        </div>
      )}
      {accepting && (
        <ConfirmDialog
          title="신고를 승인할까요?"
          confirmLabel="승인"
          onConfirm={async () => {
            await handle(accepting.reportId, true)
            setAccepting(undefined)
          }}
          onClose={() => setAccepting(undefined)}
        >
          {accepting.nextSanction === null ? (
            <p>
              메시지를 가리고, {accepting.author.nickname}에게{' '}
              <b>채팅 경고나 채팅 금지</b>를 줍니다. 신고가 모여 이미 가려진
              메시지면 제재가 늘지 않습니다.
            </p>
          ) : (
            <p>
              내용을 가리고, {accepting.author.nickname}에게{' '}
              <b>{SANCTION_LABELS[accepting.nextSanction]}</b>를 줍니다.
            </p>
          )}
          <p>승인하면 되돌릴 수 없습니다.</p>
        </ConfirmDialog>
      )}
    </>
  )
}
