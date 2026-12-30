import type { MouseEvent } from 'react'
import { NOT_READY_LABEL } from '../vscode/notReady'
import { IdeIcon } from './IdeIcon'
import type { IdeIconName } from './ideIcons'
import styles from './ToolWindow.module.css'

type ToolWindowActionProps = {
  icon: IdeIconName
  label: string
  // 누르면 목록이 열리는 버튼인지. true면 오른쪽 아래에 작은 세모를 겹쳐 그린다
  hasDropdown?: boolean
  // 지금은 누를 수 없으면 true. 흐리게 보인다 (실행 중이 아닐 때의 정지 버튼)
  isDisabled?: boolean
  // 없으면 아직 만들지 않은 버튼이라 누를 수 없다. 위장이 깨지지 않게 흐리게 하지는 않는다
  // [React] MouseEvent: 누른 버튼의 위치를 알아야 하는 메뉴가 있어서 이벤트를 같이 넘긴다
  onClick?: (event: MouseEvent<HTMLButtonElement>) => void
}

// Project 창과 Terminal 창 머리글 오른쪽의 작은 아이콘 버튼
export function ToolWindowAction({
  icon,
  label,
  hasDropdown = false,
  isDisabled = false,
  onClick,
}: ToolWindowActionProps) {
  // 동작이 없으면 버튼 이름 뒤에 '개발 중'을 붙여 왜 눌리지 않는지 알려 준다
  const title = onClick || isDisabled ? label : `${label} (${NOT_READY_LABEL})`
  return (
    <button
      type="button"
      className={isDisabled ? styles.disabledAction : styles.action}
      title={title}
      aria-label={title}
      disabled={isDisabled || !onClick}
      onClick={onClick}
    >
      <IdeIcon name={icon} />
      {hasDropdown && <IdeIcon name="dropdown" />}
    </button>
  )
}
