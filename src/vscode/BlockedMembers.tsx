import { useState } from 'react'
import { deleteBlock } from '../api/block'
import { toErrorMessage } from '../api/client'
import { useBlockedMembers } from '../domains/friend/useBlockedMembers'
import listStyles from './FriendsSection.module.css'
import styles from './SettingsPage.module.css'

// 차단 목록 (#243). Friends 목차에서 Show Blocked를 눌렀을 때만 그려지고, 그때 목록을 받는다
export function BlockedMembers() {
  const { blockedMembers, errorMessage, reload } = useBlockedMembers()
  // [React] useState: 차단 풀기가 실패했을 때의 문구
  const [unblockErrorMessage, setUnblockErrorMessage] = useState<string>()

  // Unblock 버튼: 차단을 풀고 목록을 다시 받는다
  const unblock = async (memberId: number) => {
    setUnblockErrorMessage(undefined)
    try {
      await deleteBlock(memberId)
      await reload()
    } catch (error) {
      setUnblockErrorMessage(toErrorMessage(error))
    }
  }

  // ??: 앞의 값이 없으면 뒤의 값을 쓴다. 두 문구 중 있는 것을 보여 준다
  const visibleErrorMessage = unblockErrorMessage ?? errorMessage

  return (
    <>
      {visibleErrorMessage && (
        <p className={styles.errorText} role="alert">
          {visibleErrorMessage}
        </p>
      )}
      {blockedMembers?.length === 0 && (
        <p className={styles.empty}>차단한 회원이 없습니다.</p>
      )}
      <ul className={listStyles.list}>
        {/* [React] 배열.map: 차단한 회원마다 한 줄씩 만든다 */}
        {blockedMembers?.map((blockedMember) => (
          <li key={blockedMember.memberId} className={listStyles.row}>
            <span className={listStyles.nickname}>
              {blockedMember.nickname}
            </span>
            <button
              type="button"
              className={styles.button}
              aria-label={`Unblock ${blockedMember.nickname}`}
              onClick={() => void unblock(blockedMember.memberId)}
            >
              Unblock
            </button>
          </li>
        ))}
      </ul>
    </>
  )
}
