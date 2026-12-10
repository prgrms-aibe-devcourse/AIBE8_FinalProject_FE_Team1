import { useState } from 'react'
import { toErrorMessage } from '../api/client'
import { Dialog } from './Dialog'
import styles from './WithdrawDialog.module.css'

type WithdrawDialogProps = {
  // 비밀번호를 넘겨 탈퇴를 요청한다. 실패하면 에러를 던진다
  onWithdraw: (password: string) => Promise<void>
  // 취소, Esc, 바깥 클릭
  onClose: () => void
}

// 회원 탈퇴 확인 창 (와이어프레임 P-14, PRIV-04). VSCode 확인 창 모양(Dialog)에 비밀번호 칸을 넣었다.
// 이메일 가입 회원은 서버가 비밀번호를 확인한다 (구글 회원은 구글 로그인(#76)이 생기면 비밀번호 칸을 뺀다)
export function WithdrawDialog({ onWithdraw, onClose }: WithdrawDialogProps) {
  // [React] useState: 비밀번호 칸 글자, 요청 중인지, 실패 문구
  const [password, setPassword] = useState('')
  const [isWithdrawing, setIsWithdrawing] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string>()

  // 탈퇴 버튼: 비밀번호가 비어 있으면 요청하지 않는다. 성공하면 부모가 비로그인 상태로 바꾸며 이 창도 사라진다
  const withdraw = async () => {
    if (isWithdrawing) {
      return
    }
    if (password === '') {
      setErrorMessage('비밀번호를 입력해 주세요.')
      return
    }
    setIsWithdrawing(true)
    setErrorMessage(undefined)
    try {
      await onWithdraw(password)
    } catch (error) {
      setErrorMessage(toErrorMessage(error))
      setIsWithdrawing(false)
    }
  }

  return (
    <Dialog
      icon="warning"
      title="정말 탈퇴할까요?"
      // 실수로 Enter를 눌러 탈퇴하지 않게, 처음 포커스가 가는 첫 번째 버튼을 '취소'로 둔다
      buttons={[
        { label: '취소', onClick: onClose },
        {
          label: isWithdrawing ? '탈퇴하는 중...' : '탈퇴',
          isPrimary: true,
          onClick: () => void withdraw(),
        },
      ]}
      onClose={onClose}
    >
      <p>탈퇴하면 바로 로그아웃되고, 2주 뒤에 계정과 개인정보가 삭제됩니다.</p>
      <p>
        쓴 글·댓글은 &quot;탈퇴한 사용자&quot;로 남았다가 2주 뒤 모두
        삭제됩니다.
      </p>
      <p>
        2주 안에는 같은 이메일·비밀번호로 로그인해 복구할 수 있고, 2주가 지나면
        되돌릴 수 없습니다.
      </p>
      {/* [React] onSubmit: 비밀번호 칸에서 Enter를 누르면 탈퇴 버튼과 같이 동작한다 */}
      <form
        className={styles.form}
        onSubmit={(event) => {
          event.preventDefault()
          void withdraw()
        }}
      >
        <input
          className={styles.passwordInput}
          type="password"
          value={password}
          placeholder="비밀번호를 입력해 탈퇴를 확인해 주세요"
          aria-label="Password"
          disabled={isWithdrawing}
          onChange={(event) => setPassword(event.target.value)}
        />
        {/* [React] 조건 && 요소: 실패 문구가 있을 때만 빨간 글자를 그린다 */}
        {errorMessage && (
          <p className={styles.errorText} role="alert">
            {errorMessage}
          </p>
        )}
      </form>
    </Dialog>
  )
}
