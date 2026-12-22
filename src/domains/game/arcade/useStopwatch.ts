import { useEffect, useState } from 'react'

// 화면에 보일 시간을 다시 그리는 간격(ms). 0.1초까지 보여 줘서 그보다 자주 그릴 필요가 없다
const TICK_MS = 100

// 판이 진행 중인 동안 흐른 시간(ms). startedAt이 있고 stoppedAt이 없으면 흐르고,
// stoppedAt이 생기면 그 시각에 멈춘다. 둘 다 Date.now() 값
// [React] 훅 안의 useState·useEffect는 이 훅을 부른 화면이 가진다
export function useStopwatch(
  startedAt: number | undefined,
  stoppedAt: number | undefined,
) {
  // [React] useState: 지금 시각. TICK_MS마다 바꿔서 흐른 시간이 다시 그려지게 한다
  const [now, setNow] = useState(() => Date.now())

  // [React] useEffect: 판이 진행 중일 때만 타이머를 돌리고, 멈추거나 화면이 닫히면 타이머를 지운다
  useEffect(() => {
    if (startedAt === undefined || stoppedAt !== undefined) {
      return
    }
    const timer = setInterval(() => setNow(Date.now()), TICK_MS)
    return () => clearInterval(timer)
  }, [startedAt, stoppedAt])

  if (startedAt === undefined) {
    return 0
  }
  return Math.max(0, (stoppedAt ?? now) - startedAt)
}
