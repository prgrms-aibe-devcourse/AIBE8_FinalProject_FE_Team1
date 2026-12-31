import { IconButton } from './IconButton'
import type { Notification } from './useNotification'
import styles from './NotificationToast.module.css'

type NotificationToastProps = {
  // 보여 줄 알림 (Workbench의 useNotification이 넘긴다)
  notification: Notification
  // X 버튼을 누르면 알림을 닫는다
  onClose: () => void
}

// VSCode 오른쪽 아래 알림처럼 상태바 위에 뜨는 작은 창 (#177).
// 키워드 구독이 실패했을 때(10개 초과, 없는 키워드, 서버 연결 실패) 이유를 보여 준다
export function NotificationToast({
  notification,
  onClose,
}: NotificationToastProps) {
  return (
    // role="alert": 화면 읽기 프로그램이 뜨자마자 읽어 준다
    <div className={styles.toast} role="alert">
      {/* [React] 조건 ? A : B: 안내면 i 아이콘, 실패면 빨간 오류 아이콘 */}
      <i
        className={
          notification.isInfo
            ? 'codicon codicon-info'
            : `codicon codicon-error ${styles.icon}`
        }
      />
      <span className={styles.message}>{notification.message}</span>
      <IconButton icon="close" label="Clear Notification" onClick={onClose} />
    </div>
  )
}
