import { useEffect, useState } from 'react'
import {
  getMyChatNickname,
  sendChatMessage,
  type ChatMessage,
} from '../../api/chat'
import { toErrorMessage } from '../../api/client'
import { addChatMessage, applyLatestMessages } from './chatMessageList'
import { connectChat } from './connectChat'

// 익명 전체 채팅의 메시지와 내 익명 이름 (#256, #260, #262). Codex 탭(CodexChat)이 쓴다.
// - messages: 오래된 순서. 다른 사람의 새 메시지도 실시간으로 들어온다. 아직 받는 중이면 undefined, 메시지가 없으면 빈 배열
// - errorMessage: 받지 못했을 때 보여 줄 문장
// - nickname: 내가 오늘 쓰는 익명 이름. 로그인하지 않았거나 아직 모르면 undefined
// - sendMessage: 메시지를 보내고 목록에 넣는다. 실패하면 에러를 던진다
export function useChatMessages(isSignedIn: boolean) {
  // [React] useState: 값이 바뀌면 이 훅을 쓰는 화면이 다시 그려진다
  const [messages, setMessages] = useState<ChatMessage[]>()
  const [errorMessage, setErrorMessage] = useState<string>()
  const [nickname, setNickname] = useState<string>()

  // [React] useEffect + []: 화면이 나타난 뒤 한 번 실행된다.
  // Codex 탭을 열 때마다 CodexChat이 새로 그려지므로 그때마다 다시 연결한다.
  // connectChat이 돌려준 함수를 그대로 return해서 화면이 사라질 때 연결을 끊는다
  useEffect(
    () =>
      connectChat({
        onLatest: (latest) =>
          setMessages((current = []) => applyLatestMessages(current, latest)),
        onMessage: (message) =>
          setMessages((current = []) => addChatMessage(current, message)),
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
    setMessages((current = []) => addChatMessage(current, sent))
    // 0시가 지나면 이름이 바뀌므로 방금 쓴 이름으로 맞춘다
    setNickname(sent.nickname)
  }

  return {
    messages,
    // 처음 조회가 실패했어도 다시 연결되어 메시지를 받았으면 실패 문구를 감춘다
    errorMessage: messages === undefined ? errorMessage : undefined,
    nickname,
    sendMessage,
  }
}
