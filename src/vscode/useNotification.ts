import { useEffect, useState } from 'react'
import { NOT_READY_MESSAGE } from './notReady'

// 알림이 저절로 사라지기까지 시간
export const NOTIFICATION_HIDE_MS = 5000

// 오른쪽 아래 알림 하나 (#177)
// - id: 같은 문장을 두 번 띄워도 새 알림으로 보고 사라지는 시간을 다시 센다
// - message: 보여 줄 문장 (예: 서버 메시지 "구독은 10개까지 할 수 있습니다.")
export type Notification = {
  id: number
  message: string
  // 실패가 아닌 안내면 true. 빨간 오류 아이콘 대신 안내 아이콘을 보여 준다
  isInfo?: boolean
}

// 오른쪽 아래 알림 창의 상태. show로 띄우면 몇 초 뒤 저절로 사라지고, close로 바로 닫는다.
// 알림은 한 번에 하나만 보인다 (새 알림이 앞 알림을 바꾼다)
export function useNotification() {
  // [React] useState: 지금 보이는 알림. undefined면 알림 창이 없다
  const [notification, setNotification] = useState<Notification>()

  // [React] useEffect + [notification]: 알림이 새로 뜰 때마다 타이머를 다시 건다.
  // return 함수가 앞 타이머를 지워서, 새 알림이 앞 알림의 남은 시간에 사라지지 않는다
  useEffect(() => {
    if (notification === undefined) {
      return
    }
    const timer = window.setTimeout(
      () => setNotification(undefined),
      NOTIFICATION_HIDE_MS,
    )
    return () => window.clearTimeout(timer)
  }, [notification])

  const show = (message: string) => {
    setNotification({ id: Date.now(), message })
  }

  // 아직 없는 기능을 눌렀을 때 (#387)
  const showNotReady = () => {
    setNotification({
      id: Date.now(),
      message: NOT_READY_MESSAGE,
      isInfo: true,
    })
  }

  const close = () => {
    setNotification(undefined)
  }

  return { notification, show, showNotReady, close }
}
