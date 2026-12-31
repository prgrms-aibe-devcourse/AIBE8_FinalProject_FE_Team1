import {
  Fragment,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
} from 'react'
import type { ChatMessage } from '../api/chat'
import { toErrorMessage } from '../api/client'
import {
  groupChatMessages,
  toDateLines,
  toWorkedForText,
} from '../domains/chat/chatMessageGroups'
import { isMyMessage } from '../domains/chat/chatMessageList'
import type { FailedMessage } from '../domains/chat/failedMessages'
import { toTimeLine } from '../domains/chat/friendChatLines'
import { restoreUnsent } from '../domains/chat/friendDrafts'
import { useChatMessages } from '../domains/chat/useChatMessages'
import {
  toSuspendedUntil,
  useChatSanction,
} from '../domains/chat/useChatSanction'
import { ChatDateLine } from './ChatDateLine'
import { CodexChatHeader } from './CodexChatHeader'
import { CodexChatRow } from './CodexChatRow'
import { CodexIcon } from './icons/CodexIcon'
import { IconButton } from './IconButton'
import { isAtBottom } from './isAtBottom'
import { isNearTop } from './isNearTop'
import { ReportDialog } from './ReportDialog'
import { isTooLong } from '../domains/chat/messageLength'
import { MessageInput, MessageLength } from './MessageInput'
import { MessageText } from './MessageText'
import styles from './CodexChat.module.css'

// 대화 제목과 첫 질문 자리에 보이는 고정 문구. 실제 메시지가 아니다
const QUESTION = 'What is everyone talking about?'

type CodexChatProps = {
  isSignedIn: boolean
  // 로그인 선택창을 연다
  onSignIn: () => void
  onSignOut: () => void
  onOpenSettings: () => void
  // Codex 톱니바퀴 메뉴의 Keyboard shortcuts → 단축키 안내 창
  onOpenShortcuts: () => void
  // 아직 없는 메시지 복사를 눌렀을 때
  onNotReady: () => void
}

// AI agent 창의 Codex 탭 내용 (#256). SecondarySideBar가 Codex 탭이 열려 있을 때만 그린다.
// 익명 전체 채팅이지만 채팅방처럼 보이지 않게 실제 Codex 창의 배치를 따른다
export function CodexChat({
  isSignedIn,
  onSignIn,
  onSignOut,
  onOpenSettings,
  onOpenShortcuts,
  onNotReady,
}: CodexChatProps) {
  const {
    messages,
    errorMessage,
    isConnectionLost,
    reconnect,
    hasOlder,
    olderErrorMessage,
    loadOlderMessages,
    nickname,
    failedMessages,
    sendMessage,
    resendMessage,
  } = useChatMessages(isSignedIn)
  const {
    message: sanctionMessage,
    isSuspended,
    checkSuspension,
  } = useChatSanction(
    isSignedIn,
    messages?.filter(
      (message) => message.hidden && isMyMessage(message, nickname),
    ).length ?? 0,
  )
  // [React] useState: Chats 처음 화면을 보고 있으면 true. 바뀌면 아래에서 처음 화면과 대화 중 하나를 골라 다시 그린다.
  // 처음 화면에서도 이 컴포넌트는 그대로 있어서 새 메시지를 계속 받는다
  const [isHome, setIsHome] = useState(false)
  // 신고 창에서 신고할 메시지의 id. 창이 닫혀 있으면 undefined
  const [reportingId, setReportingId] = useState<number>()

  // [React] useRef: 화면의 요소를 직접 가리킨다. 스크롤 위치는 화면에 그리는 값이 아니라서 state로 두지 않는다
  const conversationRef = useRef<HTMLDivElement>(null)

  // 맨 아래를 보고 있으면 true. 스크롤할 때마다 바뀌는데 화면에 그리는 값이 아니라서 state 대신 ref에 둔다
  const isAtBottomRef = useRef(true)

  // 이전 메시지가 앞에 붙었는지, 그만큼 목록이 얼마나 길어졌는지 알아내려고 바뀌기 전 값을 담아 둔다
  const firstIdRef = useRef<number>(undefined)
  const scrollHeightRef = useRef(0)

  // [React] useLayoutEffect: 메시지를 화면에 넣은 직후, 눈에 보이기 전에 실행된다.
  // 맨 아래를 보고 있을 때만 새 메시지까지 내린다. 위로 올려 옛 메시지를 읽는 중이면 그대로 둔다.
  // 이전 메시지가 앞에 붙었으면 길어진 만큼 내려서 읽던 메시지를 같은 자리에 둔다
  useLayoutEffect(() => {
    const conversation = conversationRef.current
    if (conversation === null) {
      return
    }
    const firstId = messages?.[0]?.id
    const previousFirstId = firstIdRef.current
    if (isAtBottomRef.current) {
      conversation.scrollTop = conversation.scrollHeight
    } else if (
      firstId !== undefined &&
      previousFirstId !== undefined &&
      firstId < previousFirstId
    ) {
      conversation.scrollTop +=
        conversation.scrollHeight - scrollHeightRef.current
    }
    firstIdRef.current = firstId
    scrollHeightRef.current = conversation.scrollHeight
    // isConnectionLost: 연결 끊김 줄이 생기면 목록이 짧아지므로 그때도 맨 아래를 맞춘다
    // isHome: 처음 화면에서 돌아오면 대화를 새로 그리므로 그때도 맨 아래를 맞춘다
  }, [messages, failedMessages, isConnectionLost, isHome])

  // [React] useEffect + [loadOlderMessages]: 메시지를 받아 다음에 받을 위치가 바뀔 때마다 실행된다.
  // 창이 길어서 50개로 다 차지 않으면 스크롤할 수 없으므로 찰 때까지 여기서 불러온다.
  // 처음 화면에서는 대화가 없어 건너뛰므로, 대화로 돌아올 때(isHome) 다시 확인한다
  useEffect(() => {
    if (
      conversationRef.current !== null &&
      isNearTop(conversationRef.current)
    ) {
      void loadOlderMessages()
    }
  }, [loadOlderMessages, isHome])

  const handleScroll = () => {
    const conversation = conversationRef.current
    if (conversation !== null) {
      isAtBottomRef.current = isAtBottom(conversation)
      // 창 너비가 바뀌면 줄바꿈이 달라져 길이도 바뀌므로 스크롤할 때마다 다시 잰다
      scrollHeightRef.current = conversation.scrollHeight
      if (isNearTop(conversation)) {
        void loadOlderMessages()
      }
    }
  }

  // 대화를 열면 늘 맨 아래의 최신 메시지부터 보여 준다
  const openConversation = () => {
    isAtBottomRef.current = true
    setIsHome(false)
  }

  const handleSend = async (content: string) => {
    // 위로 올려 둔 채 보내도 내가 보낸 메시지가 보이게 맨 아래로 내린다
    isAtBottomRef.current = true
    try {
      await sendMessage(content)
    } catch (error) {
      checkSuspension(error)
      throw error
    }
    // 처음 화면에서 보냈으면 보낸 메시지가 있는 대화를 연다. 서버가 거절하면 에러가 나서 여기까지 오지 않는다
    setIsHome(false)
  }

  const lastMessageAt = messages?.at(-1)?.createdAt

  return (
    <>
      <CodexChatHeader
        title={isHome ? 'Chats' : QUESTION}
        isHome={isHome}
        onOpenHome={() => setIsHome(true)}
        chatTitle={QUESTION}
        lastMessageAt={lastMessageAt}
        onOpenConversation={openConversation}
        isSignedIn={isSignedIn}
        onSignIn={onSignIn}
        onSignOut={onSignOut}
        onOpenSettings={onOpenSettings}
        onOpenShortcuts={onOpenShortcuts}
      />
      {/* [React] 조건 ? A : B: 처음 화면이면 Home을, 아니면 대화를 그린다 */}
      {isHome ? (
        <Home
          lastMessageAt={lastMessageAt}
          onOpenConversation={openConversation}
        />
      ) : (
        // [React] ref: 이 div를 conversationRef에 담는다
        <div
          ref={conversationRef}
          className={styles.conversation}
          onScroll={handleScroll}
        >
          {messages?.length === 0 && failedMessages.length === 0 ? (
            <EmptyConversation />
          ) : (
            <>
              <p className={styles.question}>{QUESTION}</p>
              {messages !== undefined && (
                <OlderStatus
                  hasOlder={hasOlder}
                  errorMessage={olderErrorMessage}
                />
              )}
              <Answer
                messages={messages}
                errorMessage={errorMessage}
                myNickname={nickname}
                onReport={isSignedIn ? setReportingId : undefined}
                onNotReady={onNotReady}
              />
              {failedMessages.length > 0 && (
                <ul className={styles.failedMessages}>
                  {failedMessages.map((message) => (
                    <FailedMessageLine
                      key={message.key}
                      message={message}
                      onResend={resendMessage}
                    />
                  ))}
                </ul>
              )}
            </>
          )}
        </div>
      )}
      {isConnectionLost && <ConnectionLost onReconnect={reconnect} />}
      {/* 로그인했는데 메시지 목록을 아직 못 받았으면 잠근다 */}
      <Composer
        isSignedIn={isSignedIn}
        nickname={nickname}
        placeholder={isHome ? 'Do anything' : 'Ask for follow-up changes'}
        isLocked={isSignedIn && (messages === undefined || isSuspended)}
        notice={sanctionMessage}
        onSignIn={onSignIn}
        onSend={handleSend}
      />
      {reportingId !== undefined && (
        <ReportDialog
          target={{ targetType: 'CHAT_MESSAGE', targetId: reportingId }}
          message={messages?.find(({ id }) => id === reportingId)}
          onClose={() => setReportingId(undefined)}
        />
      )}
    </>
  )
}

type ConnectionLostProps = {
  onReconnect: () => void
}

// 입력창 바로 위의 한 줄 (#267). 목록을 어디까지 올려 두었든 보이도록 목록 밖에 둔다
function ConnectionLost({ onReconnect }: ConnectionLostProps) {
  return (
    // role="alert": 화면 낭독기가 연결 끊김을 바로 읽는다
    <div role="alert" className={styles.connectionLost}>
      <i className="codicon codicon-debug-disconnect" aria-hidden="true" />
      연결 끊김
      <button type="button" className={styles.linkButton} onClick={onReconnect}>
        다시 연결
      </button>
    </div>
  )
}

type HomeProps = {
  // 마지막 메시지의 서버 시각. 아직 받지 못했거나 메시지가 없으면 undefined
  lastMessageAt: string | undefined
  onOpenConversation: () => void
}

// 새 대화나 ←를 누르면 보이는 Chats 처음 화면 (#296). 대화는 익명 전체 채팅 하나뿐이다
function Home({ lastMessageAt, onOpenConversation }: HomeProps) {
  return (
    <div className={styles.home}>
      <CodexChatRow
        title={QUESTION}
        lastMessageAt={lastMessageAt}
        onSelect={onOpenConversation}
      />
      <div className={styles.homeLogo}>
        <CodexIcon size={44} />
      </div>
      {/* 실제 Codex 창의 모양만 흉내 낸 글자라 화면 낭독기에서는 숨긴다 */}
      <p className={styles.workLocally} aria-hidden="true">
        <i className="codicon codicon-device-desktop" />
        Work locally
      </p>
    </div>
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

type OlderStatusProps = {
  hasOlder: boolean
  // 이전 메시지를 받지 못했을 때의 문장. 실패하지 않았으면 undefined
  errorMessage: string | undefined
}

// 메시지 목록 맨 위의 한 줄 (#264). 맨 위까지 올렸을 때만 보인다.
// 받기 시작할 때 줄이 생기면 화면이 밀리므로 이전 메시지가 있으면 늘 Thinking을 그려 둔다
function OlderStatus({ hasOlder, errorMessage }: OlderStatusProps) {
  if (errorMessage !== undefined) {
    return <p role="alert">{errorMessage}</p>
  }
  return hasOlder ? (
    <p className={styles.status}>Thinking</p>
  ) : (
    <p className={styles.olderEnd}>이전 메시지가 없습니다</p>
  )
}

type AnswerProps = {
  // useChatMessages가 준 값. 받는 중이면 undefined
  messages: ChatMessage[] | undefined
  errorMessage: string | undefined
  // 내가 오늘 쓰는 익명 이름. 아직 모르면 undefined
  myNickname: string | undefined
  // 신고 창을 연다. 로그인하지 않았으면 undefined
  onReport: ((messageId: number) => void) | undefined
  onNotReady: () => void
}

// Codex의 답변 자리. 실패 문구, 받는 중 표시, 메시지 목록 가운데 하나를 그린다
function Answer({
  messages,
  errorMessage,
  myNickname,
  onReport,
  onNotReady,
}: AnswerProps) {
  if (errorMessage !== undefined) {
    // role="alert": 화면 낭독기가 실패 문구를 바로 읽는다
    return <p role="alert">{errorMessage}</p>
  }
  if (messages === undefined) {
    return <p className={styles.status}>Thinking</p>
  }
  const groups = groupChatMessages(messages)
  // 0시를 넘겨 메시지를 보내거나 받으면 오늘이 바뀌므로 그릴 때마다 날짜를 새로 구한다
  const dateLines = toDateLines(groups, getKoreaToday())
  return (
    <>
      {/* [React] map: 묶음마다 답변 하나를, 그 안에서 메시지마다 한 줄을 그린다.
          key는 React가 항목을 구분하는 값이다 */}
      {groups.map((group, index) => (
        // [React] Fragment: 화면에 태그를 더하지 않고 날짜 줄과 답변을 하나로 묶는다. key를 달아야 해서 <> 대신 쓴다
        <Fragment key={group[0].id}>
          <ChatDateLine text={dateLines[index]} />
          <section className={styles.answer}>
            <p className={styles.status}>
              {toWorkedForText(group)}
              <i className="codicon codicon-chevron-right" aria-hidden="true" />
            </p>
            <ol className={styles.messages}>
              {group.map((message, messageIndex) => (
                <MessageLine
                  key={message.id}
                  message={message}
                  previous={group[messageIndex - 1]}
                  isMine={isMyMessage(message, myNickname)}
                  // 내 이름을 모르면 다른 창에서 보낸 내 메시지를 구분하지 못해 신고 버튼을 보여 주지 않는다
                  onReport={
                    message.hidden ||
                    myNickname === undefined ||
                    isMyMessage(message, myNickname)
                      ? undefined
                      : onReport
                  }
                />
              ))}
            </ol>
            {/* 실제 Codex 답변 아래의 아이콘. 복사는 아직 없어서 누르면 개발 중 알림이 뜨고, 점 세 개는 모양만 있다 */}
            <div className={styles.answerActions}>
              <IconButton icon="copy" label="Copy" onClick={onNotReady} />
              <i className="codicon codicon-ellipsis" aria-hidden="true" />
            </div>
          </section>
        </Fragment>
      ))}
      <ChatDateLine text={dateLines[groups.length]} />
    </>
  )
}

type MessageLineProps = {
  message: ChatMessage
  // 같은 묶음의 바로 앞 메시지. 묶음의 첫 메시지면 undefined
  previous: ChatMessage | undefined
  // 내가 쓴 메시지면 true. 오른쪽에 말풍선으로 그린다 (#355)
  isMine: boolean
  // 신고 창을 연다. 신고할 수 없는 메시지면 undefined
  onReport: ((messageId: number) => void) | undefined
}

// 메시지 한 줄. 오른쪽 위에 시각을 적고, 다른 사람의 메시지는 끝에 익명 이름을 적는다
function MessageLine({
  message,
  previous,
  isMine,
  onReport,
}: MessageLineProps) {
  const timeLine = toTimeLine(message, previous)
  return (
    <li
      className={`${isMine ? styles.mine : ''} ${message.hidden ? styles.hidden : ''}`}
    >
      {/* [React] 조건 && <태그>: 시각이 있을 때만 그린다 */}
      {timeLine !== undefined && (
        <span className={styles.time}>{timeLine}</span>
      )}
      {isMine ? (
        <p className={styles.bubble}>
          {/* 내 이름은 입력창에 보이므로 여기서는 화면 낭독기만 읽는다 */}
          <span className={styles.screenReaderOnly}>{message.nickname}</span>
          <MessageText message={message} />
        </p>
      ) : (
        <>
          <MessageText message={message} />{' '}
          <span className={styles.sender}>{message.nickname}</span>
        </>
      )}
      {onReport !== undefined && (
        <span className={styles.report}>
          <IconButton
            icon="report"
            label={`Report Message from ${message.nickname}`}
            onClick={() => onReport(message.id)}
          />
        </span>
      )}
    </li>
  )
}

type FailedMessageLineProps = {
  message: FailedMessage
  // useChatMessages의 resendMessage. 실패해도 에러를 던지지 않는다
  onResend: (message: FailedMessage) => Promise<void>
}

// 서버가 받지 못한 내 메시지 한 줄 (#265). 성공하면 목록에서 빠지면서 이 줄도 사라진다
function FailedMessageLine({ message, onResend }: FailedMessageLineProps) {
  // [React] useState: 다시 보내는 동안 true. 버튼을 막아 같은 메시지를 두 번 보내지 않는다
  const [isSending, setIsSending] = useState(false)

  const handleResend = async () => {
    setIsSending(true)
    await onResend(message)
    setIsSending(false)
  }

  return (
    <li className={styles.mine}>
      <p className={styles.bubble}>{message.content}</p>
      <div>
        <span role="alert" className={styles.failedReason}>
          <i className="codicon codicon-error" aria-hidden="true" />
          {message.reason}
        </span>
        <button
          type="button"
          className={styles.linkButton}
          disabled={isSending}
          onClick={() => void handleResend()}
        >
          다시 보내기
        </button>
      </div>
    </li>
  )
}

// 한국의 오늘 날짜 (예: 2026-12-26). 서버 시각이 한국 시각이라 접속한 곳의 날짜를 쓰지 않는다.
// sv-SE는 날짜를 이 모양으로 적는 지역 설정이다
function getKoreaToday(): string {
  return new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' })
}

type ComposerProps = {
  isSignedIn: boolean
  // 내가 오늘 쓰는 익명 이름. 아직 모르면 undefined
  nickname: string | undefined
  // 입력창이 비었을 때 보이는 안내 문구
  placeholder: string
  // true면 입력과 보내기를 막는다
  isLocked: boolean
  // 채팅 경고나 금지 안내. 없으면 undefined
  notice: string | undefined
  // 로그인하지 않고 입력창을 누르면 부른다
  onSignIn: () => void
  // useChatMessages의 sendMessage. 서버가 거절하면 에러를 던진다
  onSend: (content: string) => Promise<void>
}

// 메시지 입력창. Enter나 화살표 버튼으로 보낸다
function Composer({
  isSignedIn,
  nickname,
  placeholder,
  isLocked,
  notice,
  onSignIn,
  onSend,
}: ComposerProps) {
  const [draft, setDraft] = useState('')
  const [isSending, setIsSending] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string>()
  const content = draft.trim()
  const inputRef = useRef<HTMLTextAreaElement>(null)
  // 이 입력창을 눌러 로그인 창을 열었으면 true
  const isSigningInRef = useRef(false)

  const handleSignIn = () => {
    isSigningInRef.current = true
    onSignIn()
  }

  // [React] useEffect + [isSignedIn]: 로그인 상태가 바뀔 때마다 실행된다.
  // 로그인 창으로 옮겨 간 커서를 입력창으로 되돌려서 로그인하면 바로 쓸 수 있게 한다
  useEffect(() => {
    if (isSignedIn && isSigningInRef.current) {
      isSigningInRef.current = false
      inputRef.current?.focus()
    }
  }, [isSignedIn])

  const handleSubmit = async (event: FormEvent) => {
    // 폼을 보낼 때 브라우저가 페이지를 새로 여는 기본 동작을 막는다
    event.preventDefault()
    if (!isSignedIn) {
      handleSignIn()
      return
    }
    if (content === '' || isTooLong(content) || isSending) {
      return
    }
    setIsSending(true)
    setErrorMessage(undefined)
    // 보내는 동안에도 이어서 쓸 수 있게 먼저 비운다 (#346)
    setDraft('')
    try {
      await onSend(content)
    } catch (error) {
      // 보내려던 글을 되돌린다. 고치거나 그대로 다시 보낼 수 있다
      setDraft((typed) => restoreUnsent(content, typed))
      // 금지 때문이면 notice가 이유를 보여 준다
      if (toSuspendedUntil(error) === undefined) {
        setErrorMessage(toErrorMessage(error))
      }
    } finally {
      setIsSending(false)
    }
  }

  return (
    // title: 마우스를 올리면 보이는 안내. 비활성 input에는 안내가 뜨지 않는 브라우저가 있어 바깥 상자에 둔다
    <form
      className={styles.composer}
      title={isSignedIn ? undefined : 'Sign in to send messages.'}
      onSubmit={(event) => void handleSubmit(event)}
    >
      {/* [React] 조건 && <태그>: 조건이 참일 때만 그린다 */}
      {notice !== undefined && (
        <p role="alert" className={styles.notice}>
          {notice}
        </p>
      )}
      {errorMessage !== undefined && (
        <p role="alert" className={styles.sendError}>
          {errorMessage}
        </p>
      )}
      {/* readOnly: 로그인하기 전에 글을 못 쓰게 한다.
          disabled와 달리 커서가 남고, 누르거나 Tab으로 들어올 수 있어서 로그인 창을 열 수 있다 */}
      <MessageInput
        ref={inputRef}
        className={styles.input}
        value={draft}
        placeholder={placeholder}
        aria-label={isSignedIn ? 'Message' : 'Message (sign in to send)'}
        disabled={isLocked}
        readOnly={!isSignedIn}
        onClick={isSignedIn ? undefined : handleSignIn}
        onChange={(event) => setDraft(event.target.value)}
      />
      <MessageLength content={draft} />
      <div className={styles.composerActions}>
        {/* 실제 Codex 창의 모양만 흉내 낸 아이콘이라 화면 낭독기에서는 숨긴다 */}
        <i className="codicon codicon-add" aria-hidden="true" />
        {/* 실제 Codex 창에서 모델 이름이 보이는 자리. 로그인하면 내 익명 이름을 적는다 */}
        <span className={styles.accessMode}>
          {isSignedIn ? nickname : 'Read only'}
        </span>
        <button
          type="submit"
          className={styles.sendButton}
          aria-label="Send"
          // 로그인하기 전에는 켜 둔다. 보내기 버튼이 꺼져 있으면 입력창에서 Enter를 눌러도 폼이 보내지지 않는다
          disabled={
            isSignedIn &&
            (isLocked || isSending || content === '' || isTooLong(content))
          }
        >
          <i className="codicon codicon-arrow-up" />
        </button>
      </div>
    </form>
  )
}
