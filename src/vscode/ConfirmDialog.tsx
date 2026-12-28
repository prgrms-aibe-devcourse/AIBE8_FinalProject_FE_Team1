import { useState, type ReactNode } from 'react'
import { toErrorMessage } from '../api/client'
import { Dialog } from './Dialog'
import styles from './SettingsPage.module.css'

type ConfirmDialogProps = {
  title: string
  // [React] children: 태그 사이에 넣은 내용. 무엇이 일어나는지 설명하는 문장들
  children: ReactNode
  // 실행 버튼 글자 (삭제, 차단, Delete)
  confirmLabel: string
  // 실행한다. 성공하면 부모가 이 창을 닫고, 실패하면 에러를 던진다
  onConfirm: () => Promise<void>
  // 취소, Esc, 바깥 클릭
  onClose: () => void
}

// 되돌리기 어려운 일을 하기 전에 한 번 더 묻는 창. 친구 삭제·차단(#243)과 자유게시판 글 지우기(#279)가 같이 쓴다
export function ConfirmDialog({
  title,
  children,
  confirmLabel,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  // [React] useState: 요청 중인지, 실패 문구
  const [isRequesting, setIsRequesting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string>()

  // 요청 중에 또 누르면 무시한다. 실패하면 창을 닫지 않고 문구를 보여 준다
  const confirm = async () => {
    if (isRequesting) {
      return
    }
    setIsRequesting(true)
    setErrorMessage(undefined)
    try {
      await onConfirm()
    } catch (error) {
      setErrorMessage(toErrorMessage(error))
      setIsRequesting(false)
    }
  }

  return (
    <Dialog
      icon="warning"
      title={title}
      // 실수로 Enter를 눌러 실행하지 않게, 처음 포커스가 가는 첫 번째 버튼을 '취소'로 둔다
      buttons={[
        { label: '취소', onClick: onClose },
        {
          label: confirmLabel,
          isPrimary: true,
          onClick: () => void confirm(),
        },
      ]}
      onClose={onClose}
    >
      {children}
      {errorMessage && (
        <p className={styles.errorText} role="alert">
          {errorMessage}
        </p>
      )}
    </Dialog>
  )
}
