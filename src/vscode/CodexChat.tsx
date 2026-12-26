import { Fragment, useEffect, useRef, useState } from 'react'
import type { ChatMessage } from '../api/chat'
import {
  groupChatMessages,
  toDateLines,
  toWorkedForText,
} from '../domains/chat/chatMessageGroups'
import { useChatMessages } from '../domains/chat/useChatMessages'
import { CodexIcon } from './icons/CodexIcon'
import styles from './CodexChat.module.css'

// 대화 제목과 첫 질문 자리에 보이는 고정 문구. 실제 메시지가 아니다
const QUESTION = 'What is everyone talking about?'

// AI agent 창의 Codex 탭 내용 (#256). SecondarySideBar가 Codex 탭이 열려 있을 때만 그린다.
// 익명 전체 채팅이지만 채팅방처럼 보이지 않게 실제 Codex 창의 배치를 따른다
export function CodexChat() {
  const { messages, errorMessage } = useChatMessages()
  // [React] useRef: 화면의 요소를 직접 가리킨다. 스크롤 위치는 화면에 그리는 값이 아니라서 state로 두지 않는다
  const conversationRef = useRef<HTMLDivElement>(null)

  // [React] useEffect: 메시지를 받아 화면에 그린 뒤 실행된다.
  // 가장 새 메시지가 맨 아래에 있어서 끝까지 내린다
  useEffect(() => {
    const conversation = conversationRef.current
    if (conversation !== null) {
      conversation.scrollTop = conversation.scrollHeight
    }
  }, [messages])

  return (
    <>
      {/* [React] ref: 이 div를 conversationRef에 담는다 */}
      <div ref={conversationRef} className={styles.conversation}>
        {messages?.length === 0 ? (
          <EmptyConversation />
        ) : (
          <>
            <p className={styles.title}>
              <i className="codicon codicon-arrow-left" aria-hidden="true" />
              {QUESTION}
            </p>
            <p className={styles.question}>{QUESTION}</p>
            <Answer messages={messages} errorMessage={errorMessage} />
          </>
        )}
      </div>
      <LockedComposer />
    </>
  )
}

function EmptyConversation() {
  return (
    <div className={styles.empty}>
      <CodexIcon size={44} />
      <p>Chat anonymously with everyone online.</p>
    </div>
  )
}

type AnswerProps = {
  // useChatMessages가 준 값. 받는 중이면 undefined
  messages: ChatMessage[] | undefined
  errorMessage: string | undefined
}

// Codex의 답변 자리. 실패 문구, 받는 중 표시, 메시지 목록 가운데 하나를 그린다
function Answer({ messages, errorMessage }: AnswerProps) {
  // [React] useState(함수): 처음 그릴 때 한 번만 실행해 값을 정한다. 다시 그려도 날짜가 바뀌지 않는다
  const [today] = useState(getKoreaToday)

  if (errorMessage !== undefined) {
    // role="alert": 화면 낭독기가 실패 문구를 바로 읽는다
    return <p role="alert">{errorMessage}</p>
  }
  if (messages === undefined) {
    return <p className={styles.status}>Thinking</p>
  }
  const groups = groupChatMessages(messages)
  const dateLines = toDateLines(groups, today)
  return (
    <>
      {/* [React] map: 묶음마다 답변 하나를, 그 안에서 메시지마다 한 줄을 그린다.
          key는 React가 항목을 구분하는 값이다 */}
      {groups.map((group, index) => (
        // [React] Fragment: 화면에 태그를 더하지 않고 날짜 줄과 답변을 하나로 묶는다. key를 달아야 해서 <> 대신 쓴다
        <Fragment key={group[0].id}>
          <DateLine text={dateLines[index]} />
          <section className={styles.answer}>
            <p className={styles.status}>
              {toWorkedForText(group)}
              <i className="codicon codicon-chevron-right" aria-hidden="true" />
            </p>
            <ol className={styles.messages}>
              {group.map((message) => (
                // [React] {message.content}는 글자로만 그려진다. 메시지 안의 주소나 HTML이 링크나 태그가 되지 않는다
                <li key={message.id}>
                  {message.content}{' '}
                  <span className={styles.sender}>
                    {message.nickname} {message.createdAt.slice(11, 16)}
                  </span>
                </li>
              ))}
            </ol>
            {/* 실제 Codex 답변 아래의 아이콘. 모양만 있어서 버튼으로 만들지 않는다 */}
            <div className={styles.answerActions} aria-hidden="true">
              <i className="codicon codicon-copy" />
              <i className="codicon codicon-ellipsis" />
            </div>
          </section>
        </Fragment>
      ))}
      <DateLine text={dateLines[groups.length]} />
    </>
  )
}

// 날짜가 바뀌는 자리의 한 줄. 실제 Codex 창에서 설정을 바꿨을 때 가운데에 뜨는 줄의 모양을 따른다
function DateLine({ text }: { text: string | undefined }) {
  // [React] null을 돌려주면 아무것도 그리지 않는다
  return text === undefined ? null : <p className={styles.dateLine}>{text}</p>
}

// 한국의 오늘 날짜 (예: 2026-12-26). 서버 시각이 한국 시각이라 접속한 곳의 날짜를 쓰지 않는다.
// sv-SE는 날짜를 이 모양으로 적는 지역 설정이다
function getKoreaToday(): string {
  return new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' })
}

// 입력할 수 없는 입력창. 보내기 API를 아직 연결하지 않아서, 입력을 받으면 보낸 글로 오해할 수 있다
function LockedComposer() {
  return (
    // title: 마우스를 올리면 보이는 안내. 비활성 input에는 안내가 뜨지 않는 브라우저가 있어 바깥 상자에 둔다
    <div className={styles.composer} title="Sending messages is coming soon.">
      {/* [React] disabled: 값을 적지 않으면 true다. 입력과 클릭을 막는다 */}
      <input
        className={styles.input}
        placeholder="Ask for follow-up changes"
        aria-label="Message (read only)"
        disabled
      />
      <div className={styles.composerActions}>
        {/* 실제 Codex 창의 모양만 흉내 낸 아이콘이라 화면 낭독기에서는 숨긴다 */}
        <i className="codicon codicon-add" aria-hidden="true" />
        {/* 실제 Codex 창에서 모델 이름이 보이는 자리 */}
        <span className={styles.accessMode}>Read only</span>
        <button
          type="button"
          className={styles.sendButton}
          aria-label="Send"
          disabled
        >
          <i className="codicon codicon-arrow-up" />
        </button>
      </div>
    </div>
  )
}
