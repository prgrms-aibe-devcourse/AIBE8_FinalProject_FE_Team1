import { useEffect, useState } from 'react'
import { toErrorMessage } from '../../api/client'
import { getFriendOmokRecords, type FriendOmokRecord } from '../../api/game'

// 친구 대국을 둔 상대마다의 상대 전적 (#248). 이 훅을 쓰는 화면이 나타날 때마다 새로 받는다
// - records: 아직 받는 중이면 undefined, 친구 대국을 둔 적이 없으면 빈 배열
// - errorMessage: 받지 못했을 때 보여 줄 문장
export function useFriendOmokRecords() {
  // [React] useState: 값이 바뀌면 이 훅을 쓰는 화면이 다시 그려진다
  const [records, setRecords] = useState<FriendOmokRecord[]>()
  const [errorMessage, setErrorMessage] = useState<string>()

  // [React] useEffect + []: 화면이 나타난 뒤 한 번 실행되어 전적을 받는다
  useEffect(() => {
    getFriendOmokRecords()
      .then(setRecords)
      .catch((error: unknown) => setErrorMessage(toErrorMessage(error)))
  }, [])

  return { records, errorMessage }
}
