import { useState } from 'react'
import {
  createReport,
  type ReportReason,
  type ReportTarget,
  type ReportTargetType,
} from '../api/report'
import {
  REPORT_REASON_LABELS,
  REPORT_REASONS,
} from '../domains/community/reportText'
import { ConfirmDialog } from './ConfirmDialog'
import { Dialog } from './Dialog'
import styles from './ReportDialog.module.css'

const TITLES: Record<ReportTargetType, string> = {
  POST: '이 이슈를 신고할까요?',
  COMMENT: '이 코멘트를 신고할까요?',
  CHAT_MESSAGE: '이 메시지를 신고할까요?',
  CHAT_ROOM_MESSAGE: '이 메시지를 신고할까요?',
}

type ReportDialogProps = {
  target: ReportTarget
  // 신고할 채팅 메시지 (#376). 글과 댓글은 넘기지 않는다
  message?: { nickname: string; content: string }
  onClose: () => void
}

// 글이나 댓글이나 채팅 메시지를 신고하는 창 (#320): 이유 고르기 → 접수했다는 안내
export function ReportDialog({ target, message, onClose }: ReportDialogProps) {
  // [React] useState: 고른 이유, 신고를 보냈는지
  const [reason, setReason] = useState<ReportReason>(REPORT_REASONS[0])
  const [isReported, setIsReported] = useState(false)

  if (isReported) {
    return (
      <Dialog
        icon="info"
        title="신고를 접수했습니다"
        buttons={[{ label: '확인', isPrimary: true, onClick: onClose }]}
        onClose={onClose}
      >
        <p>관리자가 확인한 뒤 처리합니다.</p>
      </Dialog>
    )
  }

  return (
    <ConfirmDialog
      title={TITLES[target.targetType]}
      confirmLabel="신고"
      onConfirm={async () => {
        await createReport(target, reason)
        setIsReported(true)
      }}
      onClose={onClose}
    >
      {message !== undefined && (
        <blockquote className={styles.quote}>
          <strong>{message.nickname}</strong>
          <span className={styles.quoteText}>{message.content}</span>
        </blockquote>
      )}
      {/* fieldset·legend: 화면을 읽어 주는 프로그램이 '신고 이유' 묶음이라고 알려 준다 */}
      <fieldset className={styles.reasons}>
        <legend>신고 이유를 골라 주세요.</legend>
        {/* [React] map: 이유마다 하나씩 그린다. checked와 onChange로 고른 값을 상태와 맞춘다 */}
        {REPORT_REASONS.map((option) => (
          <label key={option} className={styles.reason}>
            <input
              type="radio"
              name="report-reason"
              checked={option === reason}
              onChange={() => setReason(option)}
            />
            {REPORT_REASON_LABELS[option]}
          </label>
        ))}
      </fieldset>
      <p>쓴 사람에게 누가 신고했는지 알려 주지 않습니다.</p>
    </ConfirmDialog>
  )
}
