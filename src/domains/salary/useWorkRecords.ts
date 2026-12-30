import { useCallback, useEffect, useState } from 'react'
import {
  deleteMyWorkRecord,
  getMyWorkRecords,
  saveMyWorkRecord,
  type WorkRecord,
} from '../../api/salary'
import { useStoredState } from '../../shared/useStoredState'
import { isWorkRecordList, toDateText } from './earnedToday'

// 날짜별 근무 기록 (#362). useSalary와 같이 로그인하면 서버에, 로그인하지 않으면 브라우저에 저장한다
// - records: 지금까지 받은 기록. 서버 기록은 loadMonth로 받은 달만 들어 있다
// - loadStatus: 이번 달 기록을 받는 중이면 loading, 받지 못했으면 failed
// - loadMonth, save, remove: 실패하면 에러를 던진다
export function useWorkRecords(isSignedIn: boolean) {
  const [localRecords, setLocalRecords] = useStoredState<WorkRecord[]>(
    'workRecords',
    [],
    isWorkRecordList,
  )
  const [serverRecords, setServerRecords] = useState<WorkRecord[]>([])
  const [loadStatus, setLoadStatus] = useState<'loading' | 'ready' | 'failed'>(
    isSignedIn ? 'loading' : 'ready',
  )
  const setRecords = isSignedIn ? setServerRecords : setLocalRecords

  // month는 '2026-12' 모양이다. 그 달의 기록만 새로 받은 것으로 바꾼다
  const loadMonth = useCallback(
    (month: string) =>
      isSignedIn
        ? getMyWorkRecords(month).then((received) =>
            setServerRecords((records) => [
              ...records.filter((record) => !record.workDate.startsWith(month)),
              ...received,
            ]),
          )
        : Promise.resolve(),
    [isSignedIn],
  )

  const reload = useCallback(
    () =>
      loadMonth(toDateText(new Date()).slice(0, 7))
        .then(() => setLoadStatus('ready'))
        .catch(() => setLoadStatus('failed')),
    [loadMonth],
  )

  // [React] useEffect: 화면이 나타난 뒤 실행된다. 로그인했을 때만 이번 달 기록을 받는다
  useEffect(() => {
    if (isSignedIn) {
      void reload()
    }
  }, [isSignedIn, reload])

  const save = async (record: WorkRecord) => {
    if (isSignedIn) {
      await saveMyWorkRecord(record)
    }
    setRecords((records) => [
      ...records.filter(({ workDate }) => workDate !== record.workDate),
      record,
    ])
  }

  const remove = async (workDate: string) => {
    if (isSignedIn) {
      await deleteMyWorkRecord(workDate)
    }
    setRecords((records) =>
      records.filter((record) => record.workDate !== workDate),
    )
  }

  return {
    records: isSignedIn ? serverRecords : localRecords,
    loadStatus,
    reload,
    loadMonth,
    save,
    remove,
  }
}
