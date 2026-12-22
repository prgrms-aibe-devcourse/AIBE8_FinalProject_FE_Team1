import { isNumber, useStoredState } from '../shared/useStoredState'

// 크기를 바꿀 수 있는 패널의 처음·최소·최대 크기(px)와 브라우저에 저장할 이름
export type SizeLimits = {
  storageKey: string
  initial: number
  min: number
  max: number
}

// 패널 하나의 크기(너비 또는 높이)를 기억하는 훅.
// 경계선(Sash)을 끌어 범위를 벗어난 크기가 들어와도 최소~최대 안으로 맞춘다
// [React] 훅: 이름이 use로 시작하는 함수. 컴포넌트 안에서 불러 상태(useState)를 함께 쓴다
export function useResizableSize({
  storageKey,
  initial,
  min,
  max,
}: SizeLimits) {
  // [React] useState: 컴포넌트가 기억하는 값. setSize를 부르면 값이 바뀌고 화면을 다시 그린다
  // 새로고침해도 크기가 남도록 브라우저에 저장한다 (useStoredState.ts).
  // 저장된 크기가 지금 범위를 벗어나면(최소 크기를 올린 뒤 등) 처음 크기로 시작한다
  const [size, setSize] = useStoredState(
    storageKey,
    initial,
    (value): value is number => isNumber(value) && value >= min && value <= max,
  )

  // 너무 작으면 min, 너무 크면 max로 맞춘다
  const resize = (newSize: number) => {
    setSize(Math.min(max, Math.max(min, newSize)))
  }

  // 설정 탭 Reset Layout: 처음 크기로 되돌린다
  const reset = () => setSize(initial)

  return { size, resize, reset }
}
