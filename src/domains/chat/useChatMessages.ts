import { useCallback, useEffect, useRef, useState } from 'react'
import {
  getChatMessages,
  getMyChatNickname,
  sendChatMessage,
} from '../../api/chat'
import { toErrorMessage } from '../../api/client'
import {
  addChatMessage,
  addOlderMessages,
  applyLatestMessages,
  type ChatHistory,
} from './chatMessageList'
import { connectChat } from './connectChat'

const EMPTY_HISTORY: ChatHistory = { messages: [], olderCursor: undefined }

// 익명 전체 채팅의 메시지와 내 익명 이름 (#256, #260, #262, #264). Codex 탭(CodexChat)이 쓴다.
// - messages: 오래된 순서. 다른 사람의 새 메시지도 실시간으로 들어온다. 아직 받는 중이면 undefined, 메시지가 없으면 빈 배열
// - errorMessage: 받지 못했을 때 보여 줄 문장
// - hasOlder: 아직 받지 않은 이전 메시지가 있으면 true
// - olderErrorMessage: 이전 메시지를 받지 못했을 때 보여 줄 문장
// - loadOlderMessages: 이전 메시지 50개를 목록 앞에 붙인다. 더 없거나 받는 중이면 아무것도 안 한다
// - nickname: 내가 오늘 쓰는 익명 이름. 로그인하지 않았거나 아직 모르면 undefined
// - sendMessage: 메시지를 보내고 목록에 넣는다. 실패하면 에러를 던진다
export function useChatMessages(isSignedIn: boolean) {
  // [React] useState: 값이 바뀌면 이 훅을 쓰는 화면이 다시 그려진다
  const [history, setHistory] = useState<ChatHistory>()
  const [errorMessage, setErrorMessage] = useState<string>()
  const [olderErrorMessage, setOlderErrorMessage] = useState<string>()
  const [nickname, setNickname] = useState<string>()
  // [React] useRef: 값이 바뀌어도 화면을 다시 그리지 않는다. 스크롤하는 동안 같은 요청을 두 번 보내지 않게 막는 표시다
  const isLoadingOlderRef = useRef(false)

  // [React] useEffect + []: 화면이 나타난 뒤 한 번 실행된다.
  // Codex 탭을 열 때마다 CodexChat이 새로 그려지므로 그때마다 다시 연결한다.
  // connectChat이 돌려준 함수를 그대로 return해서 화면이 사라질 때 연결을 끊는다
  useEffect(
    () =>
      connectChat({
        onLatest: (latest) =>
          setHistory((current = EMPTY_HISTORY) =>
            applyLatestMessages(current, latest),
          ),
        onMessage: (message) =>
          setHistory((current = EMPTY_HISTORY) => ({
            ...current,
            messages: addChatMessage(current.messages, message),
          })),
        onLoadError: (error) => setErrorMessage(toErrorMessage(error)),
      }),
    [],
  )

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
    // [React] return 함수: 로그아웃하거나 화면이 사라질 때 실행된다. 앞 계정의 이름을 지운다
    return () => {
      isCancelled = true
      setNickname(undefined)
    }
  }, [isSignedIn])

  const sendMessage = async (content: string) => {
    const sent = await sendChatMessage(content)
    // [React] set 함수에 함수를 넘기면 응답을 기다리는 동안 바뀐 최신 목록(current)에 넣는다
    setHistory((current = EMPTY_HISTORY) => ({
      ...current,
      messages: addChatMessage(current.messages, sent),
    }))
    // 0시가 지나면 이름이 바뀌므로 방금 쓴 이름으로 맞춘다
    setNickname(sent.nickname)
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
      const older = await getChatMessages(cursor)
      setHistory((current = EMPTY_HISTORY) =>
        addOlderMessages(current, cursor, older),
      )
    } catch (error) {
      setOlderErrorMessage(toErrorMessage(error))
    } finally {
      isLoadingOlderRef.current = false
    }
  }, [cursor])

  return {
    messages: history?.messages,
    hasOlder: cursor !== undefined,
    olderErrorMessage,
    loadOlderMessages,
    // 처음 조회가 실패했어도 다시 연결되어 메시지를 받았으면 실패 문구를 감춘다
    errorMessage: history === undefined ? errorMessage : undefined,
    nickname,
    sendMessage,
  }
}
