const FIRST_RETRY_DELAY_MS = 1000
const MAX_RETRY_DELAY_MS = 30_000

type SocketOptions = {
  // 새 연결을 만든다. 연결할 때마다 부른다. 만들지 못하면 실패한 연결과 똑같이 다시 시도한다
  openSocket: () => Promise<WebSocket>
  // 연결될 때마다 부른다. 끊긴 동안 놓친 것을 조회해서 채운다
  onConnected: () => Promise<void>
  // 서버가 보낸 글자를 받았을 때
  onMessage: (data: string) => void
  // 연속으로 끊기거나 실패한 횟수가 바뀌었을 때. 다시 연결되면 0을 넘긴다
  onFailedCountChange?: (failedCount: number) => void
}

export type SocketConnection = {
  // 연결을 닫고 다시 연결하지 않는다
  disconnect: () => void
  // 다음 차례를 기다리지 않고 바로 다시 연결한다. 이미 연결하는 중이면 아무것도 안 한다
  reconnect: () => void
}

// 연결을 열어 두고, 끊기면 1초, 2초, 4초…로 간격을 늘리며(최대 30초) 다시 연결한다 (#262, #315)
export function keepSocketConnected({
  openSocket,
  onConnected,
  onMessage,
  onFailedCountChange,
}: SocketOptions): SocketConnection {
  let isStopped = false
  let failedCount = 0
  // 다음 차례를 기다리는 동안에만 값이 있다
  let retryTimer: ReturnType<typeof setTimeout> | undefined
  let socket: WebSocket | undefined

  const changeFailedCount = (count: number) => {
    failedCount = count
    onFailedCountChange?.(count)
  }

  const retryLater = () => {
    if (isStopped) {
      return
    }
    const delay = Math.min(
      FIRST_RETRY_DELAY_MS * 2 ** failedCount,
      MAX_RETRY_DELAY_MS,
    )
    changeFailedCount(failedCount + 1)
    retryTimer = setTimeout(connect, delay)
  }

  const listen = (opened: WebSocket) => {
    // 연결을 만드는 사이에 멈췄으면 쓰지 않고 닫는다
    if (isStopped) {
      opened.close()
      return
    }
    socket = opened
    opened.onopen = () => {
      // 서버는 연결되기 전의 메시지를 다시 보내지 않으므로 연결된 뒤에 채운다.
      // 채우지 못하면 빈 곳이 남으므로 연결을 닫고 처음부터 다시 연결한다
      onConnected().then(
        () => {
          if (!isStopped) {
            changeFailedCount(0)
          }
        },
        () => opened.close(),
      )
    }
    opened.onmessage = (event: MessageEvent<string>) => {
      if (!isStopped) {
        onMessage(event.data)
      }
    }
    // 연결하지 못했을 때도 불린다
    opened.onclose = retryLater
  }

  const connect = () => {
    retryTimer = undefined
    openSocket().then(listen, retryLater)
  }

  connect()

  return {
    disconnect: () => {
      isStopped = true
      clearTimeout(retryTimer)
      socket?.close()
    },
    reconnect: () => {
      if (retryTimer !== undefined) {
        // 기다리던 다음 차례를 지우지 않으면 연결이 두 개가 된다
        clearTimeout(retryTimer)
        connect()
      }
    },
  }
}
