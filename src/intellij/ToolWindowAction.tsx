import type { MouseEvent } from 'react'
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
  // 없으면 눌러도 아무 일도 일어나지 않는다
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
  return (
    <button
      type="button"
      className={styles.action}
      title={label}
      aria-label={label}
      disabled={isDisabled}
      onClick={onClick}
    >
      <IdeIcon name={icon} />
      {hasDropdown && <IdeIcon name="dropdown" />}
    </button>
  )
}
