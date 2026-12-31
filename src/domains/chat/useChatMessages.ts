import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  getMyChatNickname,
  sendChatMessage,
  type ChatMessage,
} from '../../api/chat'
import { toErrorMessage, toErrorResponse } from '../../api/client'
import {
  addChatMessage,
  addOlderMessages,
  addReceivedMessage,
  applyLatestMessages,
  type ChatHistory,
} from './chatMessageList'
import { connectChat, loadChatMessages } from './connectChat'
import { toUndelivered, type FailedMessage } from './failedMessages'

const FAILED_REASON = '전송 실패'

const EMPTY_HISTORY: ChatHistory<ChatMessage> = {
  messages: [],
  olderCursor: undefined,
}

// 익명 전체 채팅의 메시지와 내 익명 이름 (#256, #260, #262, #264, #265, #267). Codex 탭(CodexChat)이 쓴다.
// - messages: 오래된 순서. 다른 사람의 새 메시지도 실시간으로 들어온다. 아직 받는 중이면 undefined, 메시지가 없으면 빈 배열
// - errorMessage: 받지 못했을 때 보여 줄 문장
// - isConnectionLost: 실시간 연결이 끊긴 뒤 다시 연결하기에 3번 연속 실패했으면 true. 그동안에도 자동으로 계속 다시 연결한다
// - reconnect: 다음 차례를 기다리지 않고 바로 다시 연결한다
// - hasOlder: 아직 받지 않은 이전 메시지가 있으면 true
// - olderErrorMessage: 이전 메시지를 받지 못했을 때 보여 줄 문장
// - loadOlderMessages: 이전 메시지 50개를 목록 앞에 붙인다. 더 없거나 받는 중이면 아무것도 안 한다
// - nickname: 내가 오늘 쓰는 익명 이름. 로그인하지 않았거나 아직 모르면 undefined
// - failedMessages: 서버가 받지 못한 내 메시지. 보낸 순서다
// - sendMessage: 메시지를 보내고 목록에 넣는다. 서버가 받지 못하면 failedMessages에 넣고, 서버가 거절하면 에러를 던진다
// - resendMessage: 받지 못한 메시지를 다시 보낸다. 또 실패하면 failedMessages에 그대로 둔다
export function useChatMessages(isSignedIn: boolean) {
  // [React] useState: 값이 바뀌면 이 훅을 쓰는 화면이 다시 그려진다
  const [history, setHistory] = useState<ChatHistory<ChatMessage>>()
  const [errorMessage, setErrorMessage] = useState<string>()
  const [isConnectionLost, setIsConnectionLost] = useState(false)
  const [olderErrorMessage, setOlderErrorMessage] = useState<string>()
  const [nickname, setNickname] = useState<string>()
  const [failedMessages, setFailedMessages] = useState<FailedMessage[]>([])
  // [React] useRef: 값이 바뀌어도 화면을 다시 그리지 않는다. 스크롤하는 동안 같은 요청을 두 번 보내지 않게 막는 표시다
  const isLoadingOlderRef = useRef(false)

  // [React] useRef: 다시 연결 버튼이 부를 함수를 담는다. 화면에 그리는 값이 아니라서 state로 두지 않는다
  const reconnectRef = useRef<() => void>(undefined)

  // [React] useEffect + [isSignedIn]: 화면이 나타난 뒤, 그리고 로그인 상태가 바뀔 때마다 실행된다.
  // Codex 탭을 열 때마다 CodexChat이 새로 그려지므로 그때마다 다시 연결한다.
  // 로그인 상태가 바뀌면 내 메시지(mine)도 달라지므로 목록을 비우고 다시 받는다 (#344).
  // return 함수는 화면이 사라질 때도 실행되어 연결을 끊는다
  useEffect(() => {
    const { disconnect, reconnect } = connectChat(
      {
        onLatest: (latest) =>
          setHistory((current = EMPTY_HISTORY) =>
            applyLatestMessages(current, latest),
          ),
        onMessage: (message) =>
          setHistory((current = EMPTY_HISTORY) =>
            addReceivedMessage(current, message),
          ),
        onLoadError: (error) => setErrorMessage(toErrorMessage(error)),
        onConnectionLostChange: setIsConnectionLost,
      },
      isSignedIn,
    )
    reconnectRef.current = reconnect
    return () => {
      disconnect()
      setHistory(undefined)
    }
  }, [isSignedIn])

  // [React] useEffect + [isSignedIn]: 처음 그려진 뒤, 그리고 로그인 상태가 바뀔 때마다 실행된다
  useEffect(() => {
    if (!isSignedIn) {
      return
    }
    // 이름을 기다리는 사이에 로그아웃했으면 결과를 버린다
    let isCancelled = false
    getMyChatNickname()
      .then((myNickname) => {
        if (!isCancelled) {
          setNickname(myNickname)
        }
      })
      // 이름을 몰라도 메시지는 보낼 수 있어서 실패 문구 대신 자리를 비워 둔다. 메시지를 보내면 이름을 알게 된다
      .catch(() => undefined)
    // [React] return 함수: 로그아웃하거나 화면이 사라질 때 실행된다.
    // 앞 계정의 이름을 지우고, 앞 계정이 쓴 메시지를 다음 계정이 다시 보내지 않게 함께 지운다
    return () => {
      isCancelled = true
      setNickname(undefined)
      setFailedMessages([])
    }
  }, [isSignedIn])

  const deliverMessage = async (content: string) => {
    const sent = await sendChatMessage(content)
    // [React] set 함수에 함수를 넘기면 응답을 기다리는 동안 바뀐 최신 목록(current)에 넣는다
    setHistory((current = EMPTY_HISTORY) => ({
      ...current,
      messages: addChatMessage(current.messages, sent),
    }))
    // 0시가 지나면 이름이 바뀌므로 방금 쓴 이름으로 맞춘다
    setNickname(sent.nickname)
  }

  const sendMessage = async (content: string) => {
    const lastMessageId = history?.messages.at(-1)?.id ?? 0
    try {
      await deliverMessage(content)
    } catch (error) {
      // 서버의 응답이 있으면 서버가 받고 거절한 것이다 (300자 초과, 도배). 고쳐 쓸 수 있게 입력창에 이유를 보여 준다
      if (toErrorResponse(error) !== undefined) {
        throw error
      }
      setFailedMessages((current) => [
        ...current,
        {
          key: crypto.randomUUID(),
          content,
          reason: FAILED_REASON,
          lastMessageId,
        },
      ])
    }
  }

  const resendMessage = async ({ key, content }: FailedMessage) => {
    try {
      await deliverMessage(content)
      setFailedMessages((current) =>
        current.filter((message) => message.key !== key),
      )
    } catch (error) {
      const reason =
        toErrorResponse(error) === undefined
          ? FAILED_REASON
          : toErrorMessage(error)
      setFailedMessages((current) =>
        current.map((message) =>
          message.key === key ? { ...message, reason } : message,
        ),
      )
    }
  }

  // [React] useCallback + [cursor]: cursor가 바뀔 때만 함수를 새로 만든다.
  // CodexChat의 useEffect가 이 함수가 바뀌면 다시 실행되므로, 실패 문구를 그릴 때는 바뀌지 않아야 요청이 되풀이되지 않는다
  const cursor = history?.olderCursor
  const loadOlderMessages = useCallback(async () => {
    if (cursor === undefined || isLoadingOlderRef.current) {
      return
    }
    isLoadingOlderRef.current = true
    setOlderErrorMessage(undefined)
    try {
      const older = await loadChatMessages(isSignedIn, cursor)
      setHistory((current = EMPTY_HISTORY) =>
        addOlderMessages(current, cursor, older),
      )
    } catch (error) {
      setOlderErrorMessage(toErrorMessage(error))
    } finally {
      isLoadingOlderRef.current = false
    }
  }, [cursor, isSignedIn])

  // [React] useMemo: 메시지나 이름이 바뀔 때만 다시 계산한다.
  // CodexChat이 이 배열이 바뀌면 스크롤을 맞추므로 그릴 때마다 새 배열을 주지 않는다
  const undelivered = useMemo(
    () => toUndelivered(failedMessages, history?.messages ?? [], nickname),
    [failedMessages, history?.messages, nickname],
  )

  return {
    messages: history?.messages,
    isConnectionLost,
    reconnect: () => reconnectRef.current?.(),
    hasOlder: cursor !== undefined,
    olderErrorMessage,
    loadOlderMessages,
    // 처음 조회가 실패했어도 다시 연결되어 메시지를 받았으면 실패 문구를 감춘다
    errorMessage: history === undefined ? errorMessage : undefined,
    nickname,
    failedMessages: undelivered,
    sendMessage,
    resendMessage,
  }
}
