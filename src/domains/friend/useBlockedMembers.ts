import { useCallback, useEffect, useState } from 'react'
import { getBlockedMembers, type BlockedMember } from '../../api/block'
import { toErrorMessage } from '../../api/client'

// 내가 차단한 회원 목록 (#243). 차단 목록을 펼친 화면이 나타날 때 받는다.
// 값의 뜻은 useFriends와 같다: 받는 중이면 undefined, 없으면 빈 배열
export function useBlockedMembers() {
  const [blockedMembers, setBlockedMembers] = useState<BlockedMember[]>()
  const [errorMessage, setErrorMessage] = useState<string>()

  // [React] useCallback: 화면을 다시 그려도 같은 함수를 써서 아래 useEffect가 한 번만 실행된다
  const reload = useCallback(
    () =>
      getBlockedMembers()
        .then((received) => {
          setBlockedMembers(received)
          setErrorMessage(undefined)
        })
        .catch((error: unknown) => setErrorMessage(toErrorMessage(error))),
    [],
  )

  // [React] useEffect: 화면이 나타난 뒤 한 번 실행되어 목록을 받는다
  useEffect(() => {
    void reload()
  }, [reload])

  return { blockedMembers, errorMessage, reload }
}
