import { useState } from 'react'
import { createBlock } from '../api/block'
import { deleteFriend, type Friend } from '../api/friend'
import { useFriends } from '../domains/friend/useFriends'
import { BlockedMembers } from './BlockedMembers'
import { FriendAddForm } from './FriendAddForm'
import { FriendConfirmDialog } from './FriendConfirmDialog'
import listStyles from './FriendsSection.module.css'
import styles from './SettingsPage.module.css'

// 확인 창에서 묻고 있는 일: 누구를(friend) 지울지, 차단할지(kind)
type PendingAction = { kind: 'remove' | 'block'; friend: Friend }

type FriendsSectionProps = {
  // 내 친구 코드. 상대가 이 코드를 넣으면 나와 친구가 된다
  myFriendCode: string
}

// 마이페이지 Friends 목차 (#243). 위에서부터 내 코드, 친구 추가, 친구 목록, 차단 목록
export function FriendsSection({ myFriendCode }: FriendsSectionProps) {
  const { friends, errorMessage, reload } = useFriends()
  // [React] useState: 확인 창에서 묻고 있는 일. undefined면 확인 창이 없다
  const [pendingAction, setPendingAction] = useState<PendingAction>()
  // 차단 목록을 펼쳤는지. 처음에는 접혀 있고 버튼을 눌러야 보인다
  const [isBlockedListOpen, setIsBlockedListOpen] = useState(false)
  // 차단할 때마다 1씩 늘린다. 펼쳐 둔 차단 목록을 새로 받게 하는 데 쓴다 (아래 key)
  const [blockCount, setBlockCount] = useState(0)

  // 확인 창에서 삭제를 눌렀을 때. 실패하면 에러가 확인 창으로 전달되어 문구로 보인다
  const removeFriend = async (friend: Friend) => {
    await deleteFriend(friend.memberId)
    setPendingAction(undefined)
    await reload()
  }

  // 확인 창에서 차단을 눌렀을 때. 서버가 친구도 끊으므로 친구 목록을 다시 받는다
  const blockFriend = async (friend: Friend) => {
    await createBlock(friend.memberId)
    setPendingAction(undefined)
    setBlockCount((count) => count + 1)
    await reload()
  }

  return (
    <>
      <div className={styles.item}>
        <h3 className={styles.title}>
          <span className={styles.section}>Friends: </span>
          My Code
        </h3>
        <p className={styles.description}>
          친구에게 이 코드를 알려 주세요. 코드를 넣은 사람과 바로 친구가 됩니다.
        </p>
        <MyCode friendCode={myFriendCode} />
      </div>

      <div className={styles.item}>
        <h3 className={styles.title}>
          <span className={styles.section}>Friends: </span>
          Add Friend
        </h3>
        <p className={styles.description}>
          친구 코드를 넣고 상대를 확인한 뒤 추가합니다.
        </p>
        {/* [React] onAdded: 추가에 성공하면 자식이 불러 준다. 친구 목록을 다시 받는다 */}
        <FriendAddForm onAdded={reload} />
      </div>

      <div className={styles.item}>
        <h3 className={styles.title}>
          <span className={styles.section}>Friends: </span>
          Friend List
        </h3>
        {errorMessage && (
          <p className={styles.errorText} role="alert">
            {errorMessage}
          </p>
        )}
        {/* [React] ?.: friends를 아직 받는 중(undefined)이면 아무것도 그리지 않는다 */}
        {friends?.length === 0 && (
          <p className={styles.empty}>아직 친구가 없습니다.</p>
        )}
        <ul className={listStyles.list}>
          {/* [React] 배열.map: 친구마다 한 줄씩 만든다. key는 React가 줄을 구별하는 값 */}
          {friends?.map((friend) => (
            <li key={friend.memberId} className={listStyles.row}>
              <span className={listStyles.nickname}>{friend.nickname}</span>
              <button
                type="button"
                className={styles.button}
                aria-label={`Remove ${friend.nickname}`}
                onClick={() => setPendingAction({ kind: 'remove', friend })}
              >
                Remove
              </button>
              <button
                type="button"
                className={styles.dangerButton}
                aria-label={`Block ${friend.nickname}`}
                onClick={() => setPendingAction({ kind: 'block', friend })}
              >
                Block
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className={styles.item}>
        <h3 className={styles.title}>
          <span className={styles.section}>Friends: </span>
          Blocked
        </h3>
        <p className={styles.description}>
          내가 차단한 회원입니다. 차단을 풀어도 친구는 돌아오지 않습니다.
        </p>
        <button
          type="button"
          className={styles.button}
          aria-expanded={isBlockedListOpen}
          onClick={() => setIsBlockedListOpen(!isBlockedListOpen)}
        >
          {isBlockedListOpen ? 'Hide Blocked' : 'Show Blocked'}
        </button>
        {/* [React] 펼쳤을 때만 그린다. 그려질 때 목록을 받으므로 접혀 있으면 요청도 없다.
            key가 바뀌면 React가 새로 만들어서, 방금 차단한 사람까지 다시 받는다 */}
        {isBlockedListOpen && <BlockedMembers key={blockCount} />}
      </div>

      {pendingAction?.kind === 'remove' && (
        <FriendConfirmDialog
          title={`${pendingAction.friend.nickname} 님을 친구에서 삭제할까요?`}
          confirmLabel="삭제"
          onConfirm={() => removeFriend(pendingAction.friend)}
          onClose={() => setPendingAction(undefined)}
        >
          <p>상대의 친구 목록에서도 사라집니다.</p>
          <p>다시 친구가 되려면 친구 코드를 넣어야 합니다.</p>
        </FriendConfirmDialog>
      )}
      {pendingAction?.kind === 'block' && (
        <FriendConfirmDialog
          title={`${pendingAction.friend.nickname} 님을 차단할까요?`}
          confirmLabel="차단"
          onConfirm={() => blockFriend(pendingAction.friend)}
          onClose={() => setPendingAction(undefined)}
        >
          <p>친구가 끊기고, 서로 친구로 추가할 수 없습니다.</p>
          <p>차단을 풀어도 친구는 돌아오지 않습니다.</p>
        </FriendConfirmDialog>
      )}
    </>
  )
}

// 내 친구 코드와 복사 버튼. 복사하면 버튼 글자가 Copied로 바뀐다
function MyCode({ friendCode }: { friendCode: string }) {
  const [isCopied, setIsCopied] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string>()

  // 브라우저가 클립보드를 막으면 실패한다. 그때는 코드를 직접 고르라고 알려 준다
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(friendCode)
      setIsCopied(true)
      setErrorMessage(undefined)
    } catch {
      setErrorMessage('복사하지 못했습니다. 코드를 직접 선택해 복사해 주세요.')
    }
  }

  return (
    <div className={styles.inlineForm}>
      <span className={listStyles.friendCode}>{friendCode}</span>
      <button
        type="button"
        className={styles.button}
        onClick={() => void copy()}
      >
        {isCopied ? 'Copied' : 'Copy'}
      </button>
      {errorMessage && (
        <p className={styles.errorText} role="alert">
          {errorMessage}
        </p>
      )}
    </div>
  )
}
