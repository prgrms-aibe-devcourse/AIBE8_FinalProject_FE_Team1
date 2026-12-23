import { useEffect, useState } from 'react'
import {
  createArcadeRecord,
  getMyArcadeRecords,
  type ArcadeGame,
  type ArcadeRecord,
} from '../../../api/arcade'
import { toErrorMessage, toErrorResponse } from '../../../api/client'

// 내 기록을 받은 상태
// - loading: 받는 중, loaded: 받음, needsLogin: 비로그인(서버가 401, 게임은 할 수 있고 기록만 안 남는다), failed: 그 밖의 실패
export type ArcadeRecordStatus = 'loading' | 'loaded' | 'needsLogin' | 'failed'

// 방금 끝낸 판을 남긴 결과. 화면은 "최고 기록!" 같은 한 줄을 보여 준다
// - saved: 남김 (newBest면 최고 기록을 바꿨다), needsLogin: 비로그인이라 안 남김, failed: 남기지 못함
export type ArcadeSaveResult =
  | { type: 'saved'; newBest: boolean }
  | { type: 'needsLogin' }
  | { type: 'failed'; message: string }

function isNotLoggedIn(error: unknown) {
  return toErrorResponse(error)?.code === 'UNAUTHORIZED_EXCEPTION'
}

// 미니게임 한 종류의 내 기록. 화면이 열리면 받고, 판이 끝나면 saveRecord로 남긴 뒤 받은 기록으로 바꾼다
export function useArcadeRecords(game: ArcadeGame) {
  // [React] useState: 화면에 보일 값. 바뀌면 기록 카드가 다시 그려진다
  const [status, setStatus] = useState<ArcadeRecordStatus>('loading')
  const [record, setRecord] = useState<ArcadeRecord>()

  // [React] useEffect + [game]: 화면이 처음 그려진 뒤, 그리고 지뢰찾기 난이도를 바꿔 game이 바뀔 때마다 받는다
  useEffect(() => {
    let isCancelled = false
    const load = async () => {
      setStatus('loading')
      try {
        const records = await getMyArcadeRecords()
        if (isCancelled) {
          return
        }
        setRecord(records.find((each) => each.game === game))
        setStatus('loaded')
      } catch (error) {
        if (isCancelled) {
          return
        }
        setStatus(isNotLoggedIn(error) ? 'needsLogin' : 'failed')
      }
    }
    void load()
    // [React] return 함수: 응답이 오기 전에 화면이 닫히거나 난이도가 바뀌면 받은 값을 버린다
    return () => {
      isCancelled = true
    }
  }, [game])

  // 끝낸 판 하나를 남긴다. 성공하면 받은 기록으로 카드를 바꾼다
  const saveRecord = async (
    score: number,
    elapsedMs: number,
  ): Promise<ArcadeSaveResult> => {
    try {
      const saved = await createArcadeRecord(game, score, elapsedMs)
      setRecord(saved.record)
      setStatus('loaded')
      return { type: 'saved', newBest: saved.newBest }
    } catch (error) {
      if (isNotLoggedIn(error)) {
        setStatus('needsLogin')
        return { type: 'needsLogin' }
      }
      return { type: 'failed', message: toErrorMessage(error) }
    }
  }

  return { status, record, saveRecord }
}
