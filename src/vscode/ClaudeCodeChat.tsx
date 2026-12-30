import {
  Fragment,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
  type MouseEvent,
} from 'react'
import { leaveChatRoom, type FriendChatMessage } from '../api/chat'
import { formatPostTime } from '../domains/community/postTime'
import {
  findChatPartner,
  toChatPartners,
  type ChatPartner,
} from '../domains/chat/chatPartners'
import {
  canSend,
  getDraft,
  type FriendDraft,
} from '../domains/chat/friendDrafts'
import { toDateLine, toTimeLine } from '../domains/chat/friendChatLines'
import { findLastReceivedId } from '../domains/chat/lastReceivedId'
import type { ChatRooms } from '../domains/chat/useChatRooms'
import { useFriendChatMessages } from '../domains/chat/useFriendChatMessages'
import { useChatSanction } from '../domains/chat/useChatSanction'
import { useFriendDrafts } from '../domains/chat/useFriendDrafts'
import { useFriends } from '../domains/friend/useFriends'
import { ChatDateLine } from './ChatDateLine'
import { ConfirmDialog } from './ConfirmDialog'
import { CountBadge } from './CountBadge'
import { IconButton } from './IconButton'
import { ClaudeCodeIcon } from './icons/ClaudeCodeIcon'
import { isAtBottom } from './isAtBottom'
import { isNearTop } from './isNearTop'
import { ReportDialog } from './ReportDialog'
import { MessageInput, MessageLength } from './MessageInput'
import { MessageText } from './MessageText'
import styles from './ClaudeCodeChat.module.css'

type ClaudeCodeChatProps = {
  // 내 회원 번호. 로그인하지 않았으면 undefined
  memberId: number | undefined
  // 내 1:1 대화방 목록과 목록을 다시 받는 함수
  chatRooms: ChatRooms
  // 로그인 선택창을 연다
  onSignIn: () => void
}

// AI agent 창의 Claude Code 탭 내용 (#293). SecondarySideBar가 Claude Code 탭이 열려 있을 때만 그린다.
// 친구와 1:1 채팅이다. 실제 Claude Code 창의 배치를 따른다
export function ClaudeCodeChat({
  memberId,
  chatRooms,
  onSignIn,
}: ClaudeCodeChatProps) {
  return (
    <>
      {/* [React] 조건 ? A : B: 로그인하지 않았으면 로그인 안내를, 아니면 1:1 채팅을 그린다.
          key: 다른 계정으로 로그인하면 앞 계정이 고른 친구를 지우고 처음부터 다시 그린다 */}
      {memberId === undefined ? (
        <>
          <SignInGuide onSignIn={onSignIn} />
          <Composer isLocked />
        </>
      ) : (
        <FriendChat key={memberId} memberId={memberId} chatRooms={chatRooms} />
      )}
    </>
  )
}

type ComposerProps = {
  // true면 쓰거나 보낼 수 없다. 로그인하지 않았거나 친구를 고르지 않았거나 대화를 아직 못 받았을 때다
  isLocked: boolean
  // 채팅 경고나 금지 안내. 없으면 undefined
  notice?: string
  // 고른 대화에 보낼 수 없는 이유. 입력창 위에 적는다. 보낼 수 있으면 undefined
  lockedReason?: string
  // 쓰던 글과 보내는 상태. 넘기지 않으면 빈 입력창이다
  draft?: FriendDraft
  // 글을 고칠 때마다 부른다
  onChange?: (content: string) => void
  // 쓴 글을 보낸다. 실패하면 이유가 draft에 담겨 온다
  onSend?: () => Promise<void>
}

// 메시지 입력창. Enter나 화살표 버튼으로 보낸다.
// 아래 줄의 나머지 아이콘은 실제 Claude Code 창의 모양만 흉내 낸 것이라 화면 낭독기에서는 숨긴다
function Composer({
  isLocked,
  notice,
  lockedReason,
  draft = getDraft({}, undefined),
  onChange,
  onSend,
}: ComposerProps) {
  const handleSubmit = (event: FormEvent) => {
    // 폼을 보낼 때 브라우저가 페이지를 새로 여는 기본 동작을 막는다
    event.preventDefault()
    void onSend?.()
  }

  return (
    // [React] onSubmit: 입력창에서 Enter를 누르거나 type="submit" 버튼을 누르면 실행된다
    <form className={styles.composer} onSubmit={handleSubmit}>
      {notice !== undefined && (
        <p role="alert" className={styles.lockedReason}>
          {notice}
        </p>
      )}
      {lockedReason !== undefined ? (
        <p role="alert" className={styles.lockedReason}>
          {lockedReason}
        </p>
      ) : (
        draft.errorMessage !== undefined && (
          <p role="alert" className={styles.sendError}>
            {draft.errorMessage}
          </p>
        )
      )}
      <div className={styles.inputRow}>
        {/* [React] value + onChange: 입력창의 글을 state에 두고, 글자를 칠 때마다 state를 바꿔 다시 그린다 */}
        <MessageInput
          className={styles.input}
          value={draft.content}
          placeholder="Ask a question or type / for commands"
          aria-label="Message"
          disabled={isLocked}
          onChange={(event) => onChange?.(event.target.value)}
        />
        <i className="codicon codicon-mic" aria-hidden="true" />
      </div>
      <MessageLength content={draft.content} />
      <div className={styles.composerActions}>
        <i className="codicon codicon-add" aria-hidden="true" />
        <span className={styles.slash} aria-hidden="true">
          /
        </span>
        <i className="codicon codicon-pulse" aria-hidden="true" />
        <span className={styles.model} aria-hidden="true">
          Opus 5.6 <span className={styles.effort}>Medium</span>
        </span>
        <span className={styles.auto} aria-hidden="true">
          <i className="codicon codicon-zap" />
          Auto
        </span>
        <button
          type="submit"
          className={styles.send}
          aria-label="Send"
          disabled={isLocked || !canSend(draft)}
        >
          <i className="codicon codicon-arrow-up" />
        </button>
      </div>
    </form>
  )
}

type SignInGuideProps = {
  onSignIn: () => void
}

function SignInGuide({ onSignIn }: SignInGuideProps) {
  return (
    <div className={styles.empty}>
      <ClaudeCodeIcon />
      <p>로그인하면 친구와 1:1로 대화할 수 있습니다.</p>
      <button type="button" className={styles.signInButton} onClick={onSignIn}>
        Sign In
      </button>
    </div>
  )
}

type FriendChatProps = {
  memberId: number
  chatRooms: ChatRooms
}

// 제목 줄과 내용과 입력창. 친구를 고르기 전에는 처음 화면을, 고르면 그 친구와 나눈 대화를 그린다
function FriendChat({ memberId, chatRooms }: FriendChatProps) {
  const { friends, errorMessage: friendsErrorMessage, reload } = useFriends()
  const { rooms, reloadRooms, readMessages } = chatRooms
  const partners = friends && rooms ? toChatPartners(friends, rooms) : undefined
  // [React] useState: 고른 상대. 아직 고르지 않았으면 undefined
  const [friend, setFriend] = useState<ChatPartner>()
  // 목록을 다시 받았을 때 고른 상대와 친구가 끊겼는지. 고른 뒤 끊겼으면 입력창을 잠근다
  const isUnfriended =
    friend !== undefined &&
    friends?.every(({ memberId: id }) => id !== friend.memberId) === true
  const current = friend && partners && findChatPartner(partners, friend)
  // 다시 친구가 된 상대의 옛 대화방이면 true. 지난 대화만 볼 수 있다 (#332)
  const isPastRoom = !isUnfriended && current?.active === false
  // [React] 그리는 중의 setState: 대화방이 없던 친구가 먼저 말을 걸어 대화방이 생기면 그 방으로 바꾸고 바로 다시 그린다
  if (friend?.roomId === undefined && current?.roomId !== undefined) {
    setFriend(current)
  }
  // 시계 아이콘을 눌러 여는 친구 목록이 열려 있으면 true
  const [isListOpen, setIsListOpen] = useState(false)
  // 채팅방을 나갈지 확인 창에서 묻고 있는 상대. 묻고 있지 않으면 undefined
  const [leaving, setLeaving] = useState<ChatPartner>()
  // 신고 창에서 신고할 메시지의 id. 창이 닫혀 있으면 undefined
  const [reportingId, setReportingId] = useState<number>()
  const {
    messages,
    errorMessage,
    hasOlder,
    olderErrorMessage,
    loadOlderMessages,
    sendMessage,
  } = useFriendChatMessages(friend?.memberId, friend?.roomId, reloadRooms)
  const {
    message: sanctionMessage,
    isSuspended,
    checkSuspension,
  } = useChatSanction(
    true,
    messages?.filter(
      (message) => message.hidden && message.senderId === memberId,
    ).length ?? 0,
  )
  const reportingMessage = messages?.find(({ id }) => id === reportingId)
  // 마이페이지에서 친구를 추가하거나 끊었을 수 있어서 목록을 볼 때마다 다시 받는다
  const reloadList = () => {
    void reload()
    void reloadRooms()
  }

  // 대화 중에 친구가 끊기거나 상대가 탈퇴하면 보낼 때 거절되어 알게 된다 (#329).
  // 목록을 다시 받으면 위의 isUnfriended나 isPastRoom이 true가 되어 입력창이 꺼진다
  const sendOrReload = async (receiverId: number, content: string) => {
    try {
      const { roomId } = await sendMessage(receiverId, content)
      // 첫 메시지를 보내면 대화방이 생긴다. 기다리는 사이에 다른 대화를 골랐으면 그대로 둔다
      setFriend((selected) =>
        selected?.memberId === receiverId && selected.roomId === friend?.roomId
          ? { ...selected, roomId }
          : selected,
      )
    } catch (error) {
      checkSuspension(error)
      reloadList()
      throw error
    }
  }
  const { draft, changeContent, send } = useFriendDrafts(
    // 쓰던 글은 새 대화방에 보낼 것이라 옛 대화방에는 보여 주지 않는다
    isPastRoom ? undefined : friend?.memberId,
    sendOrReload,
  )
  // [React] useState: 대화의 맨 아래를 보고 있으면 true. 스크롤해서 맨 아래를 벗어나면 false가 된다
  const [isAtLatest, setIsAtLatest] = useState(true)
  // 맨 아래에서 본 마지막 메시지의 id. 위로 올려 둔 동안 온 메시지는 이 id보다 크다 (#347)
  const [seenId, setSeenId] = useState<number>()
  // [React] 그리는 중의 setState: 새로 연 대화는 늘 맨 아래의 최신 메시지부터 보여 준다. 대화를 받는 동안 messages가 undefined다
  if (messages === undefined && !isAtLatest) {
    setIsAtLatest(true)
  }
  const latestId = messages?.at(-1)?.id
  if (isAtLatest && seenId !== latestId) {
    setSeenId(latestId)
  }

  const friendId = friend?.memberId
  const roomId = friend?.roomId
  const canFindReceived = messages !== undefined && friendId !== undefined
  const lastReceivedId = canFindReceived
    ? findLastReceivedId(messages, friendId)
    : undefined
  const lastReadId = canFindReceived
    ? findLastReceivedId(messages, friendId, seenId)
    : undefined
  // [React] useEffect: 대화를 열거나 맨 아래에서 상대의 새 메시지를 볼 때마다 실행되어 거기까지 읽었다고 알린다
  useEffect(() => {
    if (roomId !== undefined && lastReadId !== undefined) {
      void readMessages(roomId, lastReadId)
    }
  }, [roomId, lastReadId, readMessages])

  const hasNewMessage = lastReceivedId !== lastReadId
  // [React] useEffect: 위로 올려 둔 동안 상대의 새 메시지가 올 때마다 실행되어 안 읽은 수를 다시 받는다
  useEffect(() => {
    if (hasNewMessage) {
      void reloadRooms()
    }
  }, [hasNewMessage, lastReceivedId, reloadRooms])

  // [React] useEffect + [isListOpen]: 목록이 열리면 실행된다.
  // 목록 밖을 누르거나 Esc를 누르면 닫도록 브라우저 이벤트를 등록한다
  useEffect(() => {
    if (!isListOpen) {
      return
    }
    const close = () => setIsListOpen(false)
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        close()
      }
    }
    window.addEventListener('click', close)
    window.addEventListener('keydown', handleKeyDown)
    // [React] return 함수: 목록이 닫힐 때 실행된다. 등록한 이벤트를 지운다
    return () => {
      window.removeEventListener('click', close)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isListOpen])

  const handleToggleList = (event: MouseEvent) => {
    // 이 클릭이 위에서 등록한 window의 click까지 가면 목록이 열리자마자 닫힌다
    event.stopPropagation()
    if (!isListOpen) {
      reloadList()
    }
    setIsListOpen(!isListOpen)
  }

  const handleSelect = (selected: ChatPartner) => {
    setFriend(selected)
    setIsListOpen(false)
  }

  const handleLeave = (partner: ChatPartner) => {
    setLeaving(partner)
    setIsListOpen(false)
  }

  // 확인 창에서 나가기를 눌렀을 때. 실패하면 에러가 확인 창으로 전달되어 문구로 보인다
  const leaveRoom = async (partner: ChatPartner) => {
    // 나가기 버튼은 대화방이 있는 줄에만 있다
    if (partner.roomId === undefined) {
      return
    }
    await leaveChatRoom(partner.roomId)
    await reloadRooms()
    if (partner.roomId === roomId) {
      setFriend(undefined)
    }
    setLeaving(undefined)
  }

  const handleSend = async () => {
    // 위로 올려 둔 채 보내도 내가 보낸 메시지가 보이게 맨 아래로 내린다. 빈 글은 보내지 않으므로 그대로 둔다
    if (canSend(draft)) {
      setIsAtLatest(true)
    }
    await send()
  }

  return (
    <>
      <div className={styles.title}>
        <span className={styles.titleText}>
          {friend === undefined ? 'Untitled' : friend.nickname}
        </span>
        {/* 실제 Claude Code 창의 사용법과 책갈피 아이콘. 모양만 있어서 버튼으로 만들지 않는다 */}
        <span className={styles.titleIcons} aria-hidden="true">
          <i className="codicon codicon-mortar-board" />
          <i className="codicon codicon-bookmark" />
        </span>
        <IconButton
          icon="clockface"
          label="Chat History"
          onClick={handleToggleList}
        />
        <IconButton
          icon="comment-add"
          label="New Chat"
          onClick={() => {
            reloadList()
            setFriend(undefined)
          }}
        />
        {isListOpen && (
          // 목록 안을 누른 클릭이 window까지 가면 목록이 닫히므로 여기서 멈춘다
          <div
            className={styles.popover}
            onClick={(event) => event.stopPropagation()}
          >
            <FriendList
              partners={partners}
              errorMessage={friendsErrorMessage}
              selected={friend}
              onSelect={handleSelect}
              onLeave={handleLeave}
            />
          </div>
        )}
      </div>
      {friend === undefined ? (
        <div className={styles.start}>
          <p className={styles.logo}>
            <ClaudeCodeIcon size={24} />
            Claude Code
          </p>
          <p>Pick a friend to start a private chat.</p>
          <FriendList
            partners={partners}
            errorMessage={friendsErrorMessage}
            onSelect={handleSelect}
            onLeave={handleLeave}
          />
        </div>
      ) : (
        <Conversation
          memberId={memberId}
          messages={messages}
          errorMessage={errorMessage}
          onReport={setReportingId}
          hasOlder={hasOlder}
          olderErrorMessage={olderErrorMessage}
          onLoadOlder={loadOlderMessages}
          isAtLatest={isAtLatest}
          onAtLatestChange={setIsAtLatest}
        />
      )}
      {/* 위로 올려 둔 동안 상대의 새 메시지가 왔을 때만 보인다 */}
      {hasNewMessage && (
        <div className={styles.newMessage}>
          <button type="button" onClick={() => setIsAtLatest(true)}>
            <i className="codicon codicon-arrow-down" aria-hidden="true" />
            <span>새 메시지</span>
          </button>
        </div>
      )}
      <Composer
        // 친구를 고르지 않았거나 대화를 아직 못 받았으면 undefined다
        isLocked={
          messages === undefined || isUnfriended || isPastRoom || isSuspended
        }
        notice={sanctionMessage}
        lockedReason={
          isUnfriended
            ? '친구가 아니어서 보낼 수 없습니다'
            : isPastRoom
              ? '지난 대화방에는 보낼 수 없습니다'
              : undefined
        }
        draft={draft}
        onChange={changeContent}
        onSend={handleSend}
      />
      {reportingId !== undefined && (
        <ReportDialog
          target={{ targetType: 'CHAT_ROOM_MESSAGE', targetId: reportingId }}
          message={
            friend &&
            reportingMessage && {
              nickname: friend.nickname,
              content: reportingMessage.content,
            }
          }
          onClose={() => setReportingId(undefined)}
        />
      )}
      {leaving !== undefined && (
        <ConfirmDialog
          title={`${leaving.nickname} 님과의 ${leaving.active ? '' : '지난 '}채팅방에서 나갈까요?`}
          confirmLabel="나가기"
          onConfirm={() => leaveRoom(leaving)}
          onClose={() => setLeaving(undefined)}
        >
          <p>지난 대화가 내 화면에서 사라지고 다시 볼 수 없습니다.</p>
          <p>상대에게는 그대로 남습니다.</p>
        </ConfirmDialog>
      )}
    </>
  )
}

type FriendListProps = {
  // 대화할 수 있는 친구와 지난 대화가 있는 상대. 아직 받는 중이면 undefined
  partners: ChatPartner[] | undefined
  // 친구 목록을 받지 못했을 때의 문장
  errorMessage: string | undefined
  // 지금 보고 있는 대화. 목록에서 색을 다르게 칠한다
  selected?: ChatPartner
  onSelect: (friend: ChatPartner) => void
  // 채팅방 나가기를 눌렀을 때
  onLeave: (friend: ChatPartner) => void
}

// 대화할 친구를 찾아 고르는 목록. 처음 화면과 시계 아이콘의 목록이 같이 쓴다
function FriendList({
  partners,
  errorMessage,
  selected,
  onSelect,
  onLeave,
}: FriendListProps) {
  const [keyword, setKeyword] = useState('')
  const [now, setNow] = useState(() => new Date())

  // [React] useEffect + []: 목록이 보이는 동안 1분마다 지금 시각을 바꿔서 '3m ago'가 맞게 보인다
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000)
    return () => clearInterval(timer)
  }, [])

  if (errorMessage !== undefined) {
    // role="alert": 화면 낭독기가 실패 문구를 바로 읽는다
    return (
      <p role="alert" className={styles.note}>
        {errorMessage}
      </p>
    )
  }
  // 아직 받는 중이면 undefined다
  if (partners === undefined) {
    return <p className={styles.note}>Loading...</p>
  }
  if (partners.length === 0) {
    return (
      <p className={styles.note}>
        아직 친구가 없습니다. 마이페이지의 Friends에서 친구 코드로 추가하세요.
      </p>
    )
  }
  const found = partners.filter((friend) =>
    friend.nickname.toLowerCase().includes(keyword.trim().toLowerCase()),
  )
  return (
    <div className={styles.friends}>
      <div className={styles.search}>
        <i className="codicon codicon-search" aria-hidden="true" />
        <input
          className={styles.input}
          value={keyword}
          placeholder="Search friends..."
          aria-label="Search friends"
          onChange={(event) => setKeyword(event.target.value)}
        />
      </div>
      {found.length === 0 && (
        <p className={styles.note}>찾는 친구가 없습니다.</p>
      )}
      <ul>
        {/* [React] map: 대화마다 한 줄을 그린다. key는 React가 항목을 구분하는 값이다.
            같은 상대가 여러 줄일 수 있어서 대화방 번호를 함께 쓴다 */}
        {found.map((friend) => (
          <li
            key={`${friend.memberId}-${friend.roomId}`}
            className={styles.friendRow}
          >
            <button
              type="button"
              className={
                friend.memberId === selected?.memberId &&
                friend.roomId === selected.roomId
                  ? `${styles.friend} ${styles.selected}`
                  : styles.friend
              }
              onClick={() => onSelect(friend)}
            >
              <i
                className="codicon codicon-comment-discussion"
                aria-hidden="true"
              />
              <span className={styles.friendText}>
                <span className={styles.friendName}>{friend.nickname}</span>
                {friend.lastMessage !== undefined && (
                  <span className={styles.lastMessage}>
                    {friend.lastMessage.content}
                  </span>
                )}
              </span>
              {!friend.active && (
                <span className={styles.pastChat}>지난 대화</span>
              )}
              {friend.lastMessage !== undefined && (
                <span className={styles.lastTime}>
                  {formatPostTime(friend.lastMessage.createdAt, now)}
                </span>
              )}
              <CountBadge count={friend.unreadCount} />
              <i className="codicon codicon-chevron-right" aria-hidden="true" />
            </button>
            {friend.roomId !== undefined && (
              <span className={styles.leave}>
                <IconButton
                  icon="sign-out"
                  label={`Leave ${friend.active ? '' : 'Past '}Chat with ${friend.nickname}`}
                  onClick={() => onLeave(friend)}
                />
              </span>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}

type MessageListProps = {
  memberId: number
  // useFriendChatMessages가 준 값. 받는 중이면 undefined
  messages: FriendChatMessage[] | undefined
  errorMessage: string | undefined
  // 신고 창을 연다
  onReport: (messageId: number) => void
}

type OlderStatusProps = {
  // 아직 받지 않은 이전 메시지가 있으면 true
  hasOlder: boolean
  // 이전 메시지를 받지 못했을 때의 문장. 실패하지 않았으면 undefined
  olderErrorMessage: string | undefined
  onLoadOlder: () => Promise<void>
}

type ConversationProps = MessageListProps &
  OlderStatusProps & {
    // 맨 아래를 보고 있으면 true. true로 바뀌면 맨 아래로 내린다
    isAtLatest: boolean
    // 스크롤해서 맨 아래에 닿거나 벗어나면 부른다
    onAtLatestChange: (isAtLatest: boolean) => void
  }

// 고른 친구와 나눈 대화. 메시지를 오래된 순으로 보여 준다
function Conversation({
  memberId,
  messages,
  errorMessage,
  onReport,
  hasOlder,
  olderErrorMessage,
  onLoadOlder,
  isAtLatest,
  onAtLatestChange,
}: ConversationProps) {
  // [React] useRef: 화면의 요소를 직접 가리킨다. 여기서는 스크롤되는 메시지 영역이다
  const messagesRef = useRef<HTMLDivElement>(null)
  // 이전 메시지가 앞에 붙었는지, 그만큼 목록이 얼마나 길어졌는지 알아내려고 바뀌기 전 값을 담아 둔다
  const firstIdRef = useRef<number>(undefined)
  const scrollHeightRef = useRef(0)

  // [React] useLayoutEffect: 메시지를 화면에 넣은 직후, 눈에 보이기 전에 실행된다.
  // 맨 아래를 보고 있을 때만 새 메시지까지 내린다. 위로 올려 지난 메시지를 읽는 중이면 그대로 둔다.
  // 이전 메시지가 앞에 붙었으면 길어진 만큼 내려서 읽던 메시지를 같은 자리에 둔다
  useLayoutEffect(() => {
    const element = messagesRef.current
    if (element === null) {
      return
    }
    const firstId = messages?.[0]?.id
    const previousFirstId = firstIdRef.current
    if (isAtLatest) {
      element.scrollTop = element.scrollHeight
    } else if (
      firstId !== undefined &&
      previousFirstId !== undefined &&
      firstId < previousFirstId
    ) {
      element.scrollTop += element.scrollHeight - scrollHeightRef.current
    }
    firstIdRef.current = firstId
    scrollHeightRef.current = element.scrollHeight
  }, [messages, isAtLatest])

  // [React] useEffect + [onLoadOlder]: 메시지를 받아 다음에 받을 위치가 바뀔 때마다 실행된다.
  // 창이 길어서 50개로 다 차지 않으면 스크롤할 수 없으므로 찰 때까지 여기서 불러온다
  useEffect(() => {
    if (messagesRef.current !== null && isNearTop(messagesRef.current)) {
      void onLoadOlder()
    }
  }, [onLoadOlder])

  const handleScroll = () => {
    const element = messagesRef.current
    if (element !== null) {
      onAtLatestChange(isAtBottom(element))
      // 창 너비가 바뀌면 줄바꿈이 달라져 길이도 바뀌므로 스크롤할 때마다 다시 잰다
      scrollHeightRef.current = element.scrollHeight
      // 받지 못했으면 스크롤할 때마다 다시 부르지 않고 다시 시도 버튼을 기다린다
      if (isNearTop(element) && olderErrorMessage === undefined) {
        void onLoadOlder()
      }
    }
  }

  return (
    <div ref={messagesRef} className={styles.messages} onScroll={handleScroll}>
      {messages !== undefined && messages.length > 0 && (
        <OlderStatus
          hasOlder={hasOlder}
          olderErrorMessage={olderErrorMessage}
          onLoadOlder={onLoadOlder}
        />
      )}
      <MessageList
        memberId={memberId}
        messages={messages}
        errorMessage={errorMessage}
        onReport={onReport}
      />
    </div>
  )
}

// 메시지 목록 맨 위의 한 줄 (#317).
// 받기 시작할 때 줄이 생기면 화면이 밀리므로 이전 메시지가 있으면 늘 Loading...을 그려 둔다
function OlderStatus({
  hasOlder,
  olderErrorMessage,
  onLoadOlder,
}: OlderStatusProps) {
  if (olderErrorMessage !== undefined) {
    return (
      <p role="alert" className={styles.olderStatus}>
        {olderErrorMessage}
        <button
          type="button"
          className={styles.retry}
          onClick={() => void onLoadOlder()}
        >
          다시 시도
        </button>
      </p>
    )
  }
  return (
    <p className={styles.olderStatus}>
      {hasOlder ? 'Loading...' : '이전 메시지가 없습니다'}
    </p>
  )
}

// 실패 문구, 받는 중 표시, 빈 대화 안내, 메시지 가운데 하나를 그린다
function MessageList({
  memberId,
  messages,
  errorMessage,
  onReport,
}: MessageListProps) {
  if (errorMessage !== undefined) {
    return (
      <div className={styles.empty}>
        <p role="alert">{errorMessage}</p>
      </div>
    )
  }
  if (messages === undefined) {
    return (
      <div className={styles.empty}>
        <p>Loading...</p>
      </div>
    )
  }
  if (messages.length === 0) {
    return (
      <div className={styles.empty}>
        <ClaudeCodeIcon size={32} />
        <p>아직 나눈 대화가 없습니다.</p>
      </div>
    )
  }
  return messages.map((message, index) => {
    const previous = messages[index - 1]
    const dateLine = toDateLine(message, previous)
    const timeLine = toTimeLine(message, previous)
    const isMine = message.senderId === memberId
    // 친구가 이어 보낸 메시지는 실제 창처럼 점과 점 사이를 세로줄로 잇는다
    const isLinked =
      !isMine && dateLine === undefined && previous?.senderId !== memberId

    return (
      // [React] Fragment: 화면에 태그를 더하지 않고 날짜 줄과 시각과 메시지를 하나로 묶는다. key를 달아야 해서 <> 대신 쓴다
      <Fragment key={message.id}>
        <ChatDateLine text={dateLine} />
        <div
          className={[
            isMine ? styles.mine : styles.theirs,
            isLinked ? styles.linked : '',
            message.hidden ? styles.hidden : '',
          ].join(' ')}
        >
          {/* [React] 조건 && <태그>: 조건이 참일 때만 그린다 */}
          {timeLine !== undefined && <p className={styles.time}>{timeLine}</p>}
          <p className={styles.content}>
            {/* 두 사람뿐이라 닉네임은 화면에 보이지 않고 화면 낭독기만 읽는다 */}
            <span className={styles.screenReaderOnly}>{message.nickname}</span>
            <MessageText message={message} />
            {!isMine && !message.hidden && (
              <span className={styles.report}>
                <IconButton
                  icon="report"
                  label={`Report Message from ${message.nickname ?? 'Friend'}`}
                  onClick={() => onReport(message.id)}
                />
              </span>
            )}
          </p>
        </div>
      </Fragment>
    )
  })
}
