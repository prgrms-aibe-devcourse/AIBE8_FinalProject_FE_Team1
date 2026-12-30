import { createAccountMenuItems } from '../vscode/accountMenu'
import type { ContextMenuItem } from '../vscode/ContextMenu'
import type { WorkbenchState } from '../vscode/useWorkbench'
import { ToolbarMenuButton } from './ToolbarMenuButton'
import styles from './IdeToolbar.module.css'

type AccountButtonProps = {
  workbench: WorkbenchState
}

// 도구 줄 오른쪽의 계정 버튼. 누르면 VSCode 화면의 Accounts와 같은 항목의 메뉴가 열린다
export function AccountButton({ workbench }: AccountButtonProps) {
  // 로그인한 회원의 이름. 비로그인이면 undefined
  const { accountName } = workbench
  return (
    <ToolbarMenuButton
      icon="user"
      label={accountName ?? 'Accounts'}
      items={createAccountMenuItems(workbench).flatMap(toFlatItems)}
      align="right"
      className={accountName && styles.signedIn}
    />
  )
}

// 하위 메뉴를 '이름 줄 + 구분선 + 항목들'로 펼친다.
// 이 버튼은 화면 오른쪽 끝에 있어, 오른쪽으로 열리는 하위 메뉴가 화면 밖으로 나간다
function toFlatItems(item: ContextMenuItem): ContextMenuItem[] {
  return item === 'separator' || !item.submenu
    ? [item]
    : [{ label: item.label, isDisabled: true }, 'separator', ...item.submenu]
}
