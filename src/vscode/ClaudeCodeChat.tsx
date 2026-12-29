import { useEffect, useState, type MouseEvent } from 'react'
import type { Friend } from '../api/friend'
import { useFriends } from '../domains/friend/useFriends'
import { IconButton } from './IconButton'
import { ClaudeCodeIcon } from './icons/ClaudeCodeIcon'
import styles from './ClaudeCodeChat.module.css'

type ClaudeCodeChatProps = {
  // 내 회원 번호. 로그인하지 않았으면 undefined
  memberId: number | undefined
  // 로그인 선택창을 연다
  onSignIn: () => void
}

// AI agent 창의 Claude Code 탭 내용 (#293). SecondarySideBar가 Claude Code 탭이 열려 있을 때만 그린다.
// 친구와 1:1 채팅이다. 실제 Claude Code 창의 배치를 따른다
export function ClaudeCodeChat({ memberId, onSignIn }: ClaudeCodeChatProps) {
  return (
    <>
      {/* [React] 조건 ? A : B: 로그인하지 않았으면 로그인 안내를, 아니면 1:1 채팅을 그린다.
          key: 다른 계정으로 로그인하면 앞 계정이 고른 친구를 지우고 처음부터 다시 그린다 */}
      {memberId === undefined ? (
        <SignInGuide onSignIn={onSignIn} />
      ) : (
        <FriendChat key={memberId} />
      )}
      <Composer />
    </>
  )
}

// 메시지 보내기는 아직 없어서 입력창을 잠가 둔다.
// 아래 줄은 실제 Claude Code 창의 모양만 흉내 낸 것이라 화면 낭독기에서는 숨긴다
function Composer() {
  return (
    <div className={styles.composer}>
      <div className={styles.inputRow}>
        <input
          className={styles.input}
          placeholder="Ask a question or type / for commands"
          aria-label="Message"
          disabled
        />
        <i className="codicon codicon-mic" aria-hidden="true" />
      </div>
      <div className={styles.composerActions} aria-hidden="true">
        <i className="codicon codicon-add" />
        <span className={styles.slash}>/</span>
        <i className="codicon codicon-pulse" />
        <span className={styles.model}>
          Opus 5.6 <span className={styles.effort}>Medium</span>
        </span>
        <span className={styles.auto}>
          <i className="codicon codicon-zap" />
          Auto
        </span>
        <span className={styles.send}>
          <i className="codicon codicon-arrow-up" />
        </span>
      </div>
    </div>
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

// 제목 줄과 그 아래 내용. 친구를 고르기 전에는 처음 화면을, 고르면 대화가 들어갈 빈 자리를 그린다
function FriendChat() {
  // [React] useState: 고른 친구. 아직 고르지 않았으면 undefined
  const [friend, setFriend] = useState<Friend>()
  // 시계 아이콘을 눌러 여는 친구 목록이 열려 있으면 true
  const [isListOpen, setIsListOpen] = useState(false)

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
    setIsListOpen(!isListOpen)
  }

  const handleSelect = (selected: Friend) => {
    setFriend(selected)
    setIsListOpen(false)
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
          onClick={() => setFriend(undefined)}
        />
        {isListOpen && (
          // 목록 안을 누른 클릭이 window까지 가면 목록이 닫히므로 여기서 멈춘다
          <div
            className={styles.popover}
            onClick={(event) => event.stopPropagation()}
          >
            <FriendList selectedId={friend?.memberId} onSelect={handleSelect} />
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
          <FriendList onSelect={handleSelect} />
        </div>
      ) : (
        <div className={styles.messages} />
      )}
    </>
  )
}

type FriendListProps = {
  // 지금 대화하는 친구. 목록에서 색을 다르게 칠한다
  selectedId?: number
  onSelect: (friend: Friend) => void
}

// 대화할 친구를 찾아 고르는 목록. 처음 화면과 시계 아이콘의 목록이 같이 쓴다
function FriendList({ selectedId, onSelect }: FriendListProps) {
  const { friends, errorMessage } = useFriends()
  const [keyword, setKeyword] = useState('')

  if (errorMessage !== undefined) {
    // role="alert": 화면 낭독기가 실패 문구를 바로 읽는다
    return (
      <p role="alert" className={styles.note}>
        {errorMessage}
      </p>
    )
  }
  // 아직 받는 중이면 undefined다
  if (friends === undefined) {
    return <p className={styles.note}>Loading...</p>
  }
  if (friends.length === 0) {
    return (
      <p className={styles.note}>
        아직 친구가 없습니다. 마이페이지의 Friends에서 친구 코드로 추가하세요.
      </p>
    )
  }
  const found = friends.filter((friend) =>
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
        {/* [React] map: 친구마다 한 줄을 그린다. key는 React가 항목을 구분하는 값이다 */}
        {found.map((friend) => (
          <li key={friend.memberId}>
            <button
              type="button"
              className={
                friend.memberId === selectedId
                  ? `${styles.friend} ${styles.selected}`
                  : styles.friend
              }
              onClick={() => onSelect(friend)}
            >
              <i
                className="codicon codicon-comment-discussion"
                aria-hidden="true"
              />
              <span className={styles.friendName}>{friend.nickname}</span>
              <i className="codicon codicon-chevron-right" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
