import type { Notification } from '../vscode/useNotification'
import { IdeIcon } from './IdeIcon'
import { ToolWindowAction } from './ToolWindowAction'
import styles from './NotificationBalloon.module.css'

type NotificationBalloonProps = {
  // 보여 줄 알림. VSCode 화면의 알림과 같은 값(useNotification)을 받는다
  notification: Notification
  // X 버튼을 누르면 알림을 닫는다
  onClose: () => void
}

// 오른쪽 아래에 뜨는 알림 풍선. 구독이나 서버 요청이 실패했을 때 이유를 보여 준다
export function NotificationBalloon({
  notification,
  onClose,
}: NotificationBalloonProps) {
  return (
    // role="alert": 화면 읽기 프로그램이 뜨자마자 읽어 준다
    <div className={styles.balloon} role="alert">
      <IdeIcon name={notification.isInfo ? 'notifications' : 'errorDialog'} />
      <span className={styles.message}>{notification.message}</span>
      <ToolWindowAction icon="closeSmall" label="Close" onClick={onClose} />
    </div>
  )
}
