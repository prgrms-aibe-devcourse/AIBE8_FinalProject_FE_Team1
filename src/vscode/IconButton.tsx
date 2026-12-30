import type { MouseEvent, ReactElement } from 'react'
import { NOT_READY_LABEL } from './notReady'
import styles from './IconButton.module.css'

type IconButtonProps = {
  // 문자열이면 Codicon 이름, 아니면 직접 그린 아이콘 컴포넌트
  icon: string | ReactElement
  label: string
  // 지금은 할 수 없는 일이면 true (예: 뒤로 갈 탭이 없음). '개발 중'은 붙이지 않는다
  isDisabled?: boolean
  // 눌렀을 때 할 일. 없으면 아직 만들지 않은 버튼이라 흐리게 보이고 누를 수 없다.
  // 누른 버튼의 위치가 필요하면(메뉴를 버튼 아래에 띄울 때) event로 받는다
  onClick?: (event: MouseEvent<HTMLButtonElement>) => void
}

// 툴바에 쓰는 아이콘 버튼
export function IconButton({
  icon,
  label,
  isDisabled = false,
  onClick,
}: IconButtonProps) {
  // 동작이 없으면 버튼 이름 뒤에 '개발 중'을 붙여 왜 눌리지 않는지 알려 준다
  const title = onClick || isDisabled ? label : `${label} (${NOT_READY_LABEL})`
  return (
    <button
      type="button"
      className={styles.iconButton}
      title={title}
      aria-label={title}
      disabled={isDisabled || !onClick}
      onClick={onClick}
    >
      {typeof icon === 'string' ? (
        <i className={`codicon codicon-${icon}`} />
      ) : (
        icon
      )}
    </button>
  )
}
