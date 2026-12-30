import { useEffect, useRef, useState } from 'react'
import { toErrorMessage } from '../api/client'
import {
  isValidPassword,
  PASSWORD_RULE_MESSAGE,
} from '../domains/member/passwordRule'
import { Dialog } from './Dialog'
import styles from './PasswordForm.module.css'

type PasswordChangeDialogProps = {
  // 비밀번호 바꾸기를 요청한다. 성공하면 부모가 이 창을 없앤다. 실패하면 에러를 던진다
  onPasswordChange: (
    currentPassword: string,
    newPassword: string,
  ) => Promise<void>
  // 취소, Esc, 바깥 클릭
  onClose: () => void
}

// 비밀번호 변경 창 (마이페이지 → Account → Change Password). 회원 탈퇴 창과 같은 모양이다
export function PasswordChangeDialog({
  onPasswordChange,
  onClose,
}: PasswordChangeDialogProps) {
  // [React] useState: 칸마다 입력한 글자, 요청 중인지, 실패 문구
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [newPasswordConfirm, setNewPasswordConfirm] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string>()

  // [React] useRef + useEffect: 창이 열리면 첫 번째 칸에 포커스를 줘서 바로 입력할 수 있게 한다.
  // 자식(Dialog)의 useEffect가 먼저 실행되므로, Dialog가 버튼에 준 포커스를 이 칸으로 옮긴다
  const firstInputRef = useRef<HTMLInputElement>(null)
  useEffect(() => {
    firstInputRef.current?.focus()
  }, [])

  // 화면에서 알 수 있는 잘못은 요청하지 않고 알려 준다. 문제가 없으면 undefined
  const findInputError = (): string | undefined => {
    if (currentPassword === '') {
      return '현재 비밀번호를 입력해 주세요.'
    }
    if (!isValidPassword(newPassword)) {
      return PASSWORD_RULE_MESSAGE
    }
    if (newPassword !== newPasswordConfirm) {
      return '새 비밀번호가 서로 다릅니다. 다시 입력해 주세요.'
    }
    return undefined
  }

  const save = async () => {
    if (isSaving) {
      return
    }
    const inputError = findInputError()
    setErrorMessage(inputError)
    if (inputError !== undefined) {
      return
    }
    setIsSaving(true)
    try {
      await onPasswordChange(currentPassword, newPassword)
    } catch (error) {
      setErrorMessage(toErrorMessage(error))
      setIsSaving(false)
    }
  }

  // 세 칸은 이름과 값만 다르다. autoComplete는 브라우저 비밀번호 관리자가 칸을 구분하는 값이다
  const fields = [
    {
      label: '현재 비밀번호',
      value: currentPassword,
      onChange: setCurrentPassword,
      autoComplete: 'current-password',
    },
    {
      label: '새 비밀번호 (8~64자, 영문·숫자·특수기호)',
      value: newPassword,
      onChange: setNewPassword,
      autoComplete: 'new-password',
    },
    {
      label: '새 비밀번호 확인',
      value: newPasswordConfirm,
      onChange: setNewPasswordConfirm,
      autoComplete: 'new-password',
    },
  ]

  return (
    <Dialog
      icon="info"
      title="비밀번호 변경"
      buttons={[
        { label: '취소', onClick: onClose },
        { label: '변경', isPrimary: true, onClick: () => void save() },
      ]}
      onClose={onClose}
    >
      <p>바꾸면 모든 기기에서 로그아웃되고, 새 비밀번호로 다시 로그인합니다.</p>
      {/* [React] onSubmit: 칸에서 Enter를 누르면 변경 버튼과 같이 동작한다 */}
      <form
        className={styles.form}
        onSubmit={(event) => {
          event.preventDefault()
          void save()
        }}
      >
        {/* [React] 배열.map: 칸마다 <input>을 하나씩 만든다. 첫 번째 칸에만 ref를 붙인다 */}
        {fields.map((field, index) => (
          <input
            key={field.label}
            ref={index === 0 ? firstInputRef : undefined}
            className={styles.passwordInput}
            type="password"
            value={field.value}
            placeholder={field.label}
            aria-label={field.label}
            autoComplete={field.autoComplete}
            // 요청하는 동안 글자를 못 바꾸게 한다. disabled와 달리 포커스가 남아 Esc를 계속 받는다
            readOnly={isSaving}
            onChange={(event) => field.onChange(event.target.value)}
          />
        ))}
        {/* 칸이 여러 개인 form은 submit 버튼이 있어야 Enter로 제출된다. 보이는 버튼은 Dialog가 그린다 */}
        <button type="submit" hidden />
      </form>
      {/* [React] 조건 && 요소: 실패 문구가 있을 때만 빨간 글자를 그린다 */}
      {errorMessage && (
        <p className={styles.errorText} role="alert">
          {errorMessage}
        </p>
      )}
    </Dialog>
  )
}
