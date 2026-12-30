import { useCallback, useEffect, useState } from 'react'
import {
  deleteMySalary,
  getMySalary,
  saveMySalary,
  type SalarySetting,
} from '../../api/salary'
import { useStoredState } from '../../shared/useStoredState'
import { isSalarySetting } from './earnedToday'

// 내 연봉과 근무 시간 (#359). 로그인하면 서버에, 로그인하지 않으면 브라우저에 저장한다.
// 계정이 바뀌면 부르는 화면이 key를 바꿔 처음부터 다시 시작한다. 그래서 앞 계정의 연봉이 남지 않는다
// - setting: 저장한 값. 없으면 undefined
// - loadStatus: 서버에서 받는 중이면 loading, 받지 못했으면 failed
// - save, remove: 실패하면 에러를 던진다
export function useSalary(isSignedIn: boolean) {
  // JSON에는 undefined가 없어서 값이 없으면 null로 저장한다
  const [localSetting, setLocalSetting] = useStoredState<SalarySetting | null>(
    'salary',
    null,
    isSalarySetting,
  )
  const [serverSetting, setServerSetting] = useState<SalarySetting>()
  const [loadStatus, setLoadStatus] = useState<'loading' | 'ready' | 'failed'>(
    isSignedIn ? 'loading' : 'ready',
  )

  const load = useCallback(
    () =>
      getMySalary()
        .then((received) => {
          setServerSetting(received)
          setLoadStatus('ready')
        })
        .catch(() => setLoadStatus('failed')),
    [],
  )

  // [React] useEffect: 화면이 나타난 뒤 실행된다. 로그인했을 때만 서버에서 받는다
  useEffect(() => {
    if (isSignedIn) {
      void load()
    }
  }, [isSignedIn, load])

  const save = async (setting: SalarySetting) => {
    if (isSignedIn) {
      await saveMySalary(setting)
      setServerSetting(setting)
    } else {
      setLocalSetting(setting)
    }
  }

  const remove = async () => {
    if (isSignedIn) {
      await deleteMySalary()
      setServerSetting(undefined)
    } else {
      setLocalSetting(null)
    }
  }

  return {
    setting: isSignedIn ? serverSetting : (localSetting ?? undefined),
    loadStatus,
    reload: load,
    save,
    remove,
  }
}
