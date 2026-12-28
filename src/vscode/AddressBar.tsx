import type { ReactNode } from 'react'
import styles from './AddressBar.module.css'

type AddressBarProps = {
  // localhost:5173/ 뒤에 붙는 주소 (예: 'omok', 'community/213')
  path: string
  // 주소 왼쪽에 놓을 버튼 (뒤로 가기, 새로고침)
  leftButtons?: ReactNode
  // 오른쪽 끝에 놓을 버튼 (창 모드)
  rightButtons?: ReactNode
}

// 웹 페이지 탭 위쪽의 브라우저 주소 줄 모양: (버튼) 지구본 · 주소 · (버튼). 주소는 보여 주기만 하고 고칠 수 없다
export function AddressBar({
  path,
  leftButtons,
  rightButtons,
}: AddressBarProps) {
  return (
    <div className={styles.addressBar}>
      {leftButtons}
      <i className="codicon codicon-globe" />
      <span className={styles.address}>localhost:5173/{path}</span>
      {rightButtons}
    </div>
  )
}
