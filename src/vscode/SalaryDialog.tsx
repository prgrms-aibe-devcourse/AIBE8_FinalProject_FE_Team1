import { useState } from 'react'
import { toErrorMessage } from '../api/client'
import type { SalarySetting } from '../api/salary'
import { Dialog, type DialogButton } from './Dialog'
import styles from './SalaryDialog.module.css'

const WON_PER_MANWON = 10_000
// 서버가 받는 가장 큰 연봉 1,000억 원
const MAX_MANWON = 10_000_000

type SalaryDialogProps = {
  // 저장한 값. 처음 입력하면 undefined
  setting: SalarySetting | undefined
  isSignedIn: boolean
  onSave: (setting: SalarySetting) => Promise<void>
  onRemove: () => Promise<void>
  onClose: () => void
}

// 연봉과 출근·퇴근 시각을 입력하는 창 (#359)
export function SalaryDialog({
  setting,
  isSignedIn,
  onSave,
  onRemove,
  onClose,
}: SalaryDialogProps) {
  // [React] useState: 입력 칸 세 개의 값, 요청 중인지, 실패 문구
  const [manwon, setManwon] = useState(
    setting ? String(setting.annualSalary / WON_PER_MANWON) : '',
  )
  const [workStartTime, setWorkStartTime] = useState(
    setting?.workStartTime ?? '09:00',
  )
  const [workEndTime, setWorkEndTime] = useState(
    setting?.workEndTime ?? '18:00',
  )
  const [isRequesting, setIsRequesting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string>()

  // 요청 중에 또 누르면 무시한다. 실패하면 창을 닫지 않고 문구를 보여 준다
  const request = async (send: () => Promise<void>) => {
    if (isRequesting) {
      return
    }
    setIsRequesting(true)
    setErrorMessage(undefined)
    try {
      await send()
      onClose()
    } catch (error) {
      setErrorMessage(toErrorMessage(error))
      setIsRequesting(false)
    }
  }

  const submit = () => {
    const annualManwon = Number(manwon)
    if (
      !Number.isInteger(annualManwon) ||
      annualManwon < 1 ||
      annualManwon > MAX_MANWON
    ) {
      setErrorMessage(
        '연봉은 1만 원부터 1,000억 원까지 만 원 단위로 입력해 주세요.',
      )
      return
    }
    if (!workStartTime || !workEndTime) {
      setErrorMessage('출근 시각과 퇴근 시각을 입력해 주세요.')
      return
    }
    if (workEndTime <= workStartTime) {
      setErrorMessage('퇴근 시각은 출근 시각보다 늦어야 합니다.')
      return
    }
    void request(() =>
      onSave({
        annualSalary: annualManwon * WON_PER_MANWON,
        workStartTime,
        workEndTime,
      }),
    )
  }

  const buttons: DialogButton[] = [{ label: '취소', onClick: onClose }]
  if (setting) {
    buttons.push({ label: '지우기', onClick: () => void request(onRemove) })
  }
  buttons.push({
    label: '저장',
    isPrimary: true,
    onClick: submit,
  })

  return (
    <Dialog
      icon="info"
      title="연봉과 근무 시간"
      buttons={buttons}
      onClose={onClose}
    >
      {/* noValidate: 틀린 값은 저장 버튼과 같은 문구로 알려 준다 */}
      <form
        className={styles.form}
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          submit()
        }}
      >
        <label className={styles.field}>
          연봉 (세후, 야근 수당 제외, 만 원)
          <input
            type="number"
            min={1}
            max={MAX_MANWON}
            step={1}
            autoFocus
            value={manwon}
            onChange={(event) => setManwon(event.target.value)}
          />
        </label>
        <label className={styles.field}>
          출근 시각
          <input
            type="time"
            value={workStartTime}
            onChange={(event) => setWorkStartTime(event.target.value)}
          />
        </label>
        <label className={styles.field}>
          퇴근 시각
          <input
            type="time"
            value={workEndTime}
            onChange={(event) => setWorkEndTime(event.target.value)}
          />
        </label>
        {/* 입력 칸에서 Enter를 누르면 저장되게 한다. 보이는 버튼은 창 아래쪽에 있다 */}
        <button type="submit" hidden />
      </form>
      <p>
        {isSignedIn
          ? '내 계정에 저장하고 나만 볼 수 있습니다.'
          : '이 브라우저에만 저장합니다.'}
      </p>
      {errorMessage && (
        <p className={styles.errorText} role="alert">
          {errorMessage}
        </p>
      )}
    </Dialog>
  )
}
