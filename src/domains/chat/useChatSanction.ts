import { useCallback, useEffect, useState } from 'react'
import { getMyChatSanction } from '../../api/chat'
import { toErrorResponse } from '../../api/client'
import type { Sanction } from '../../api/report'
import { toChatSanctionMessage } from './chatSanctionText'

// 내 시계가 서버보다 빠르면 금지가 풀리기 전에 다시 묻게 된다. 그때 쉬지 않고 되묻지 않게 두는 간격
const MIN_RECHECK_MS = 10_000

// 채팅이 금지되어 보내지 못한 실패면 언제까지인지 돌려준다. 다른 실패면 undefined
export function toSuspendedUntil(error: unknown): string | undefined {
  const response = toErrorResponse(error)
  return response?.code === 'CHAT_SUSPENDED_EXCEPTION'
    ? response.errors?.suspendedUntil
    : undefined
}

// 내 채팅 경고와 금지 (#337). 전체 채팅과 1:1 채팅이 함께 쓴다.
// myHiddenCount: 화면에 보이는 내 메시지 가운데 가려진 개수. 바뀌면 제재도 바뀌었을 수 있어 다시 받는다
// - message: 입력창 위에 보일 안내. 제재가 없으면 undefined
// - isSuspended: 지금 금지되어 보낼 수 없으면 true
// - checkSuspension: 보내기가 실패했을 때 부른다. 금지 때문이면 바로 금지된 것으로 바꾼다
export function useChatSanction(isSignedIn: boolean, myHiddenCount: number) {
  const [sanction, setSanction] = useState<Sanction>()
  // 금지가 끝날 시각이 되면 1씩 늘려 서버에 다시 묻는다
  const [recheckCount, setRecheckCount] = useState(0)

  // [React] useEffect: 로그인 상태나 내 가려진 메시지 수가 바뀌거나 다시 물을 때가 되면 실행된다
  useEffect(() => {
    if (!isSignedIn) {
      return
    }
    let isCurrent = true
    getMyChatSanction()
      .then((received) => {
        if (isCurrent) {
          setSanction(received)
        }
      })
      // 받지 못하면 안내만 보이지 않는다. 금지 중인지는 보낼 때 서버가 다시 확인한다
      .catch(() => {
        if (isCurrent) {
          setSanction(undefined)
        }
      })
    // [React] return 함수: 다시 받기 전에 실행된다. 늦게 온 앞 응답이 새 응답을 덮지 않게 한다
    return () => {
      isCurrent = false
    }
  }, [isSignedIn, myHiddenCount, recheckCount])

  // 로그아웃하면 앞 계정의 제재를 지운다
  useEffect(() => () => setSanction(undefined), [isSignedIn])

  // [React] useEffect + [sanction]: 금지 중이면 끝나는 시각에 맞춰 타이머를 건다. 새로고침하지 않아도 다시 보낼 수 있다
  useEffect(() => {
    if (!sanction?.suspendedUntil) {
      return
    }
    // 서버 시각은 한국 시각이고 시간대 표시가 없다
    const leftMs = Date.parse(`${sanction.suspendedUntil}+09:00`) - Date.now()
    const timer = setTimeout(
      () => setRecheckCount((count) => count + 1),
      Math.max(leftMs, MIN_RECHECK_MS),
    )
    return () => clearTimeout(timer)
  }, [sanction])

  const checkSuspension = useCallback((error: unknown) => {
    const suspendedUntil = toSuspendedUntil(error)
    if (suspendedUntil !== undefined) {
      setSanction({ count: 1, type: null, suspendedUntil })
    }
  }, [])

  return {
    message: sanction && toChatSanctionMessage(sanction),
    isSuspended: Boolean(sanction?.suspendedUntil),
    checkSuspension,
  }
}
