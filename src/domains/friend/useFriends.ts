import { useCallback, useEffect, useState } from 'react'
import { toErrorMessage } from '../../api/client'
import { getFriends, type Friend } from '../../api/friend'

// 내 친구 목록 (#243). 마이페이지가 쓰고, 채팅·게임처럼 친구를 골라야 하는 화면도 이 훅을 가져다 쓴다.
// - friends: 최근에 친구가 된 순서. 아직 받는 중이면 undefined, 친구가 없으면 빈 배열
// - errorMessage: 받지 못했을 때 보여 줄 문장
// - reload: 친구를 추가·삭제·차단한 뒤 서버에서 다시 받는다
export function useFriends() {
  // [React] useState: 값이 바뀌면 이 훅을 쓰는 화면이 다시 그려진다
  const [friends, setFriends] = useState<Friend[]>()
  const [errorMessage, setErrorMessage] = useState<string>()

  // [React] useCallback: 화면을 다시 그려도 같은 함수를 쓴다. 매번 새 함수면 아래 useEffect가 끝없이 다시 실행된다
  const reload = useCallback(
    () =>
      getFriends()
        .then((received) => {
          setFriends(received)
          setErrorMessage(undefined)
        })
        .catch((error: unknown) => setErrorMessage(toErrorMessage(error))),
    [],
  )

  // [React] useEffect: 화면이 나타난 뒤 한 번 실행되어 목록을 받는다
  useEffect(() => {
    void reload()
  }, [reload])

  return { friends, errorMessage, reload }
}
