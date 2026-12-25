import type { FriendOmokRecord } from '../api/game'
import { useFriends } from '../domains/friend/useFriends'
import { useFriendOmokRecords } from '../domains/game/useFriendOmokRecords'
import styles from './OmokFriendInvite.module.css'

// 상대 전적 한 줄. 예) "3승 1패 0무". 아직 둔 적이 없으면 "첫 대국"
function toFriendRecordText(record: FriendOmokRecord | undefined) {
  return record === undefined
    ? '첫 대국'
    : `${record.winCount}승 ${record.loseCount}패 ${record.drawCount}무`
}

// [React] props: 부모(OmokLobby)가 넘겨주는 값
type OmokFriendInviteProps = {
  // [초대]를 누르면 그 친구의 회원 번호로 부른다
  onInvite: (friendId: number) => void
}

// 오목 처음 화면의 "친구와 두기" (#248). 친구마다 닉네임 · 나와의 상대 전적 · [초대] 버튼을 보여 준다
export function OmokFriendInvite({ onInvite }: OmokFriendInviteProps) {
  const { friends, errorMessage: friendsError } = useFriends()
  const { records, errorMessage: recordsError } = useFriendOmokRecords()
  const errorMessage = friendsError ?? recordsError

  return (
    <section className={styles.friendInvite}>
      <h3 className={styles.title}>친구와 두기</h3>
      {/* [React] &&: 왼쪽이 참일 때만 그린다. 친구가 없을 때와 받지 못했을 때 안내한다 */}
      {friends?.length === 0 && (
        <p className={styles.note}>
          아직 친구가 없습니다. 마이페이지의 Friends에서 친구 코드로 추가하세요.
        </p>
      )}
      {errorMessage !== undefined && (
        <p className={styles.note}>{errorMessage}</p>
      )}
      <ul className={styles.list}>
        {/* [React] map: 친구마다 한 줄. friends?.는 아직 받는 중이면 건너뛴다 */}
        {friends?.map((friend) => (
          <li key={friend.memberId} className={styles.row}>
            <span className={styles.nickname}>{friend.nickname}</span>
            {/* 전적을 받은 뒤에만 보여 준다. 받는 중에 "첫 대국"이 잠깐 보이지 않게 한다 */}
            {records !== undefined && (
              <span className={styles.record}>
                {toFriendRecordText(
                  records.find((record) => record.friendId === friend.memberId),
                )}
              </span>
            )}
            <button
              type="button"
              className={styles.inviteButton}
              aria-label={`${friend.nickname} 님 초대`}
              onClick={() => onInvite(friend.memberId)}
            >
              초대
            </button>
          </li>
        ))}
      </ul>
      <p className={styles.note}>
        흑백은 랜덤입니다. 점수에 반영되지 않고 상대 전적만 남습니다.
      </p>
    </section>
  )
}
