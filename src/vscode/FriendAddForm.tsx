import { useState } from 'react'
import { toErrorMessage } from '../api/client'
import { createFriend, getFriendProfile } from '../api/friend'
import styles from './SettingsPage.module.css'

type FriendAddFormProps = {
  // 친구가 추가된 뒤 부른다 (부모가 친구 목록을 다시 받는다)
  onAdded: () => Promise<void>
}

// 친구 추가 입력칸 (#243). 두 단계다: 코드를 넣고 Find → 상대 닉네임을 확인하고 Add
export function FriendAddForm({ onAdded }: FriendAddFormProps) {
  // [React] useState: 입력칸 글자, 찾은 상대 닉네임(찾기 전이면 undefined), 요청 중인지, 실패 문구
  const [friendCode, setFriendCode] = useState('')
  const [foundNickname, setFoundNickname] = useState<string>()
  const [isRequesting, setIsRequesting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string>()

  // Find와 Add가 같이 쓴다: 요청하는 동안 버튼을 막고, 실패하면 서버가 준 문구를 보여 준다
  const request = async (action: () => Promise<void>) => {
    setIsRequesting(true)
    setErrorMessage(undefined)
    try {
      await action()
    } catch (error) {
      setFoundNickname(undefined)
      setErrorMessage(toErrorMessage(error))
    } finally {
      setIsRequesting(false)
    }
  }

  const find = async () => {
    const profile = await getFriendProfile(friendCode)
    setFoundNickname(profile.nickname)
  }

  const add = async () => {
    await createFriend(friendCode)
    setFriendCode('')
    setFoundNickname(undefined)
    await onAdded()
  }

  return (
    // [React] onSubmit: 입력칸에서 Enter를 눌러도 Find와 같이 동작한다. preventDefault로 페이지 새로고침을 막는다
    <form
      className={styles.inlineForm}
      onSubmit={(event) => {
        event.preventDefault()
        void request(find)
      }}
    >
      {/* pattern: 코드는 영문과 숫자뿐이라, 다른 글자가 있으면 브라우저가 요청 전에 막고 title을 보여 준다 */}
      <input
        className={styles.textInput}
        value={friendCode}
        placeholder="친구 코드"
        aria-label="Friend code"
        pattern="[A-Za-z0-9]+"
        title="영문과 숫자로 된 친구 코드"
        disabled={isRequesting}
        onChange={(event) => {
          // 붙여 넣을 때 딸려 온 공백은 뺀다. 코드를 고치면 전에 찾은 사람과 문구는 지운다
          setFriendCode(event.target.value.trim())
          setFoundNickname(undefined)
          setErrorMessage(undefined)
        }}
      />
      {/* [React] 조건 ? A : B: 상대를 찾기 전에는 Find, 찾은 뒤에는 닉네임과 Add·Cancel을 그린다 */}
      {foundNickname === undefined ? (
        <button
          type="submit"
          className={styles.button}
          disabled={friendCode === '' || isRequesting}
        >
          Find
        </button>
      ) : (
        <>
          <span role="status">{foundNickname} 님을 친구로 추가할까요?</span>
          <button
            type="button"
            className={styles.button}
            disabled={isRequesting}
            onClick={() => void request(add)}
          >
            Add
          </button>
          <button
            type="button"
            className={styles.button}
            disabled={isRequesting}
            onClick={() => setFoundNickname(undefined)}
          >
            Cancel
          </button>
        </>
      )}
      {errorMessage && (
        <p className={styles.errorText} role="alert">
          {errorMessage}
        </p>
      )}
    </form>
  )
}
