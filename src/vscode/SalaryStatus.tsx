import { useEffect, useState } from 'react'
import type { SalarySetting, WorkRecord } from '../api/salary'
import type { AuthState } from '../domains/member/useAuth'
import {
  toDateText,
  toEarnedToday,
  toOvertime,
} from '../domains/salary/earnedToday'
import { useSalary } from '../domains/salary/useSalary'
import { useWorkRecords } from '../domains/salary/useWorkRecords'
import { OvertimeDialog } from './OvertimeDialog'
import { SalaryDialog } from './SalaryDialog'
import styles from './SalaryStatus.module.css'

type SalaryStatusProps = {
  authState: AuthState
  // 상태 표시줄 버튼 모양. VSCode와 IntelliJ가 다르다
  className: string
}

// 맨 아래 상태 표시줄의 오늘 찬 월급 (SAL-01, #359). 누르면 연봉과 근무 시간을 입력한다
export function SalaryStatus({ authState, className }: SalaryStatusProps) {
  // 로그인했는지 알기 전에는 어디에 저장된 연봉을 보여 줄지 모른다
  if (authState.status === 'checking') {
    return null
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

type SalaryButtonProps = {
  isSignedIn: boolean
  className: string
}

function SalaryButton({ isSignedIn, className }: SalaryButtonProps) {
  const salary = useSalary(isSignedIn)
  const work = useWorkRecords(isSignedIn)
  const [openDialog, setOpenDialog] = useState<'salary' | 'overtime'>()
  const { setting } = salary
  const now = useNow(setting !== undefined)

  // 받지 못했는데 입력 창을 열면 저장해 둔 값이 없는 것처럼 보이므로 다시 받기만 한다
  if (salary.loadStatus === 'failed' || work.loadStatus === 'failed') {
    return (
      <button
        type="button"
        className={className}
        title="월급 정보를 불러오지 못했습니다. 누르면 다시 불러옵니다"
        onClick={() => {
          void salary.reload()
          void work.reload()
        }}
      >
        Salary: Retry
      </button>
    )
  }
  if (salary.loadStatus === 'loading' || work.loadStatus === 'loading') {
    return null
  }

  const today = toDateText(now)
  const todayRecord = work.records.find((record) => record.workDate === today)
  const closeDialog = () => setOpenDialog(undefined)

  return (
    <>
      <button
        type="button"
        className={className}
        title={
          setting
            ? '오늘 찬 월급입니다. 누르면 야근을 기록하거나 연봉을 바꿉니다'
            : '연봉을 넣으면 오늘 찬 월급이 보입니다'
        }
        onClick={() => setOpenDialog(setting ? 'overtime' : 'salary')}
      >
        {setting ? (
          <span className={styles.amount}>
            {toStatusText(setting, todayRecord, now)}
          </span>
        ) : (
          'Salary'
        )}
      </button>
      {openDialog === 'overtime' && setting && (
        <OvertimeDialog
          setting={setting}
          records={work.records}
          now={now}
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

// 연봉에서 나온 금액과 야근 금액은 더하지 않고 나눠서 보여 준다
function toStatusText(
  setting: SalarySetting,
  todayRecord: WorkRecord | undefined,
  now: Date,
): string {
  const base = `Today: ₩${toEarnedToday(setting, now).toLocaleString('ko-KR')}`
  const overtime = todayRecord && toOvertime(setting, todayRecord, now)
  return overtime?.ms
    ? `${base} + OT ₩${overtime.amount.toLocaleString('ko-KR')}`
    : base
}

// 지금 시각. isTicking이면 1초마다 바뀐다
function useNow(isTicking: boolean): Date {
  const [now, setNow] = useState(() => new Date())

  // [React] useEffect: 연봉이 있는 동안 1초마다 지금 시각을 바꾼다. 없어지면 멈춘다
  useEffect(() => {
    if (!isTicking) {
      return
    }
    const timer = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(timer)
  }, [isTicking])

  return now
}
