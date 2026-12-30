import { useEffect, useState } from 'react'
import { getMySanction, type Sanction } from '../../api/report'

// 로그인한 회원의 제재 상태를 받는다. reloadKey가 바뀌면 다시 받는다.
// 받지 못하면 안내만 보이지 않는다. 정지 중인지는 글을 쓸 때 서버가 다시 확인한다
export function useMySanction(
  memberId: number | undefined,
  reloadKey: string,
): Sanction | undefined {
  // 누구의 상태인지 함께 둔다. 다른 회원으로 로그인하면 앞 회원의 안내가 보이지 않는다
  const [state, setState] = useState<{ memberId: number; sanction: Sanction }>()

  // [React] useEffect + [memberId, reloadKey]: 둘 중 하나가 바뀔 때마다 받는다. 늦게 온 앞 응답이 덮지 않게 isCurrent로 막는다
  useEffect(() => {
    if (memberId === undefined) {
      return
    }
    let isCurrent = true
    getMySanction()
      .then((sanction) => {
        if (isCurrent) {
          setState({ memberId, sanction })
        }
      })
      .catch(() => {
        if (isCurrent) {
          setState(undefined)
        }
      })
    return () => {
      isCurrent = false
    }
  }, [memberId, reloadKey])

  return state?.memberId === memberId ? state?.sanction : undefined
}
