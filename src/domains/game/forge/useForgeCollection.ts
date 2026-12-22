import { useEffect, useState } from 'react'
import { toErrorMessage } from '../../../api/client'
import { getForgeCollection } from '../../../api/forge'

// 도감 칸 하나의 이름. 예) "WANDERER:2" (여행자의 장검의 +11~15 모습)
export function toCollectionKey(kind: string, tier: number) {
  return `${kind}:${tier}`
}

// 대장간 도감 탭 (#207). 탭이 열릴 때 모은 칸을 받는다.
// 대장간 화면에 들어온 것 자체가 로그인한 뒤라서 비로그인 안내는 따로 두지 않는다
export function useForgeCollection() {
  // [React] useState: 모은 칸 이름 묶음. Set이라 칸마다 모았는지 바로 찾는다
  const [discovered, setDiscovered] = useState<Set<string>>(new Set())
  const [total, setTotal] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState<string>()

  // [React] useEffect + []: 도감 탭이 처음 그려진 뒤 한 번 받는다
  useEffect(() => {
    let isCancelled = false
    const load = async () => {
      try {
        const collection = await getForgeCollection()
        if (isCancelled) {
          return
        }
        setDiscovered(
          new Set(
            collection.discovered.map(({ kind, tier }) =>
              toCollectionKey(kind, tier),
            ),
          ),
        )
        setTotal(collection.total)
      } catch (error) {
        if (!isCancelled) {
          setErrorMessage(toErrorMessage(error))
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false)
        }
      }
    }
    void load()
    // [React] return 함수: 받기 전에 탭을 바꾸면 늦게 온 응답을 버린다
    return () => {
      isCancelled = true
    }
  }, [])

  return { discovered, total, isLoading, errorMessage }
}
