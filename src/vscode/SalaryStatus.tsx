import { useEffect, useState } from 'react'
import type { SalarySetting } from '../api/salary'
import type { AuthState } from '../domains/member/useAuth'
import { toEarnedToday } from '../domains/salary/earnedToday'
import { useSalary } from '../domains/salary/useSalary'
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
  const { setting, loadStatus, reload, save, remove } = useSalary(isSignedIn)
  const [isDialogOpen, setIsDialogOpen] = useState(false)

  if (loadStatus === 'loading') {
    return null
  }
  // 받지 못했는데 입력 창을 열면 저장해 둔 값이 없는 것처럼 보이므로 다시 받기만 한다
  if (loadStatus === 'failed') {
    return (
      <button
        type="button"
        className={className}
        title="연봉을 불러오지 못했습니다. 누르면 다시 불러옵니다"
        onClick={() => void reload()}
      >
        Salary: Retry
      </button>
    )
  }

  return (
    <>
      <button
        type="button"
        className={className}
        title={
          setting
            ? '오늘 찬 월급입니다. 누르면 연봉과 근무 시간을 바꿉니다'
            : '연봉을 넣으면 오늘 찬 월급이 보입니다'
        }
        onClick={() => setIsDialogOpen(true)}
      >
        {setting ? <EarnedToday setting={setting} /> : 'Salary'}
      </button>
      {isDialogOpen && (
        <SalaryDialog
          setting={setting}
          isSignedIn={isSignedIn}
          onSave={save}
          onRemove={remove}
          onClose={() => setIsDialogOpen(false)}
        />
      )}
    </>
  )
}

// 1초마다 다시 그리는 부분. 따로 두어 상태 표시줄의 다른 부분은 다시 그리지 않는다
function EarnedToday({ setting }: { setting: SalarySetting }) {
  const [now, setNow] = useState(() => new Date())

  // [React] useEffect: 화면에 있는 동안 1초마다 지금 시각을 바꾼다. 사라지면 멈춘다
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  return (
    <span className={styles.amount}>
      Today: ₩{toEarnedToday(setting, now).toLocaleString('ko-KR')}
    </span>
  )
}
