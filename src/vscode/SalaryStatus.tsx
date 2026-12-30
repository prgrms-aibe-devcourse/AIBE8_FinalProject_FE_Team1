import { useState } from 'react'
import type { AuthState } from '../domains/member/useAuth'
import { useSalary } from '../domains/salary/useSalary'
import { useWorkRecords } from '../domains/salary/useWorkRecords'
import { Dialog } from './Dialog'
import { OvertimeDialog } from './OvertimeDialog'
import { SalaryDialog } from './SalaryDialog'

// 옆자리에서 봐도 월급인지 모르게 붙인 이름 (#373)
const LABEL = 'Time Tracker'

type SalaryStatusProps = {
  authState: AuthState
  // 왼쪽 아이콘 줄의 버튼 모양. VSCode와 IntelliJ가 다르다
  className: string
}

// 왼쪽 아이콘 줄의 시계 (SAL-01, #373). 누르면 월급 현황 창이나 연봉 입력 창이 열린다
export function SalaryStatus({ authState, className }: SalaryStatusProps) {
  // 로그인했는지 알기 전에는 어디에 저장된 연봉을 보여 줄지 모른다
  if (authState.status === 'checking') {
    return <ClockButton className={className} />
  }
  const memberId =
    authState.status === 'signedIn' ? authState.member.id : undefined
  return (
    <SalaryButton
      // [React] key: 계정이 바뀌면 새로 만들어서 앞 계정의 연봉을 버린다
      key={memberId ?? 'guest'}
      isSignedIn={memberId !== undefined}
      className={className}
    />
  )
}

type ClockButtonProps = {
  className: string
  onClick?: () => void
}

function ClockButton({ className, onClick }: ClockButtonProps) {
  return (
    <button
      type="button"
      className={className}
      title={LABEL}
      aria-label={LABEL}
      onClick={onClick}
    >
      <i className="codicon codicon-clockface" />
    </button>
  )
}

type SalaryButtonProps = {
  isSignedIn: boolean
  className: string
}

function SalaryButton({ isSignedIn, className }: SalaryButtonProps) {
  const salary = useSalary(isSignedIn)
  const work = useWorkRecords(isSignedIn)
  const [openDialog, setOpenDialog] = useState<
    'salary' | 'overtime' | 'loadFailed'
  >()
  const { setting } = salary
  const loadStatuses = [salary.loadStatus, work.loadStatus]
  const closeDialog = () => setOpenDialog(undefined)

  const open = () => {
    // 받지 못했는데 입력 창을 열면 저장해 둔 값이 없는 것처럼 보이므로 다시 불러오게 한다
    if (loadStatuses.includes('failed')) {
      setOpenDialog('loadFailed')
    } else if (!loadStatuses.includes('loading')) {
      setOpenDialog(setting ? 'overtime' : 'salary')
    }
  }

  const retry = () => {
    closeDialog()
    void salary.reload()
    void work.reload()
  }

  return (
    <>
      <ClockButton className={className} onClick={open} />
      {openDialog === 'loadFailed' && (
        <Dialog
          icon="warning"
          title="불러오지 못했습니다"
          buttons={[
            { label: '다시 불러오기', onClick: retry },
            { label: '닫기', onClick: closeDialog },
          ]}
          onClose={closeDialog}
        >
          잠시 뒤에 다시 시도해 주세요.
        </Dialog>
      )}
      {openDialog === 'overtime' && setting && (
        <OvertimeDialog
          setting={setting}
          records={work.records}
          onLoadMonth={work.loadMonth}
          onSave={work.save}
          onRemove={work.remove}
          onEditSalary={() => setOpenDialog('salary')}
          onClose={closeDialog}
        />
      )}
      {openDialog === 'salary' && (
        <SalaryDialog
          setting={setting}
          isSignedIn={isSignedIn}
          onSave={salary.save}
          onRemove={salary.remove}
          onClose={closeDialog}
        />
      )}
    </>
  )
}
