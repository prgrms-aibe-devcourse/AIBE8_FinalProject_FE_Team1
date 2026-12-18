import { useRef, type PointerEvent } from 'react'
import styles from './Sash.module.css'

// 경계선 방향
// - vertical: 세로로 긴 선. 좌우로 끌어서 너비를 바꾼다 (사이드바 | 에디터 | AI agent 창)
// - horizontal: 가로로 긴 선. 위아래로 끌어서 높이를 바꾼다 (에디터 / 터미널)
export type SashOrientation = 'vertical' | 'horizontal'

// [React] props: 이 컴포넌트를 쓰는 쪽(Workbench)이 넘겨주는 값
type SashProps = {
  orientation: SashOrientation
  // 지금 크기(px). 끌기 시작할 때의 크기를 기억하는 데 쓴다
  size: number
  // 마우스를 오른쪽·아래로 움직일 때 크기가 커지면 1, 작아지면 -1
  // 예) 왼쪽 사이드바는 경계를 오른쪽으로 끌면 커지므로 1,
  //     오른쪽 AI agent 창은 경계를 오른쪽으로 끌면 작아지므로 -1
  growDirection: 1 | -1
  // 끄는 동안 새 크기를 알려준다. 최소·최대 크기 제한은 받는 쪽(useResizableSize)이 한다
  onResize: (newSize: number) => void
}

// 끌기를 시작한 순간의 마우스 위치와 패널 크기
type DragStart = {
  pointerPosition: number
  size: number
}

// VSCode에서 패널 사이 경계선을 Sash라고 부른다. 이 선을 끌면 옆 패널의 크기가 바뀐다.
// Workbench가 사이드바·에디터·터미널·AI agent 창 사이에 하나씩 둔다
export function Sash({
  orientation,
  size,
  growDirection,
  onResize,
}: SashProps) {
  // [React] useRef: 값을 기억하지만, 값이 바뀌어도 화면을 다시 그리지 않는다.
  // 끄는 동안 마우스가 움직일 때마다 바뀌는 값이라 useState 대신 useRef를 쓴다
  // undefined면 지금 끌고 있지 않다는 뜻
  const dragStartRef = useRef<DragStart>(undefined)

  // 세로 선이면 마우스의 x(가로 위치), 가로 선이면 y(세로 위치)만 본다
  const getPointerPosition = (event: PointerEvent) =>
    orientation === 'vertical' ? event.clientX : event.clientY

  // 경계선을 누르면 → 시작 위치·크기를 기억하고 → 끌기 시작
  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    // 끄는 동안 글자가 파랗게 선택되지 않게 막는다
    event.preventDefault()
    // 마우스가 경계선 밖(에디터·터미널 위)으로 나가도 이 경계선이 계속 마우스 움직임을 받게 한다
    event.currentTarget.setPointerCapture(event.pointerId)
    dragStartRef.current = { pointerPosition: getPointerPosition(event), size }
  }

  // 끄는 중이면 → 움직인 거리만큼 크기를 바꿔서 → 부모(Workbench)에 알린다
  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const dragStart = dragStartRef.current
    if (dragStart === undefined) {
      return
    }
    const movedDistance = getPointerPosition(event) - dragStart.pointerPosition
    onResize(dragStart.size + movedDistance * growDirection)
  }

  // 마우스 버튼을 떼면 → 끌기 끝
  const handlePointerUp = () => {
    dragStartRef.current = undefined
  }

  return (
    <div
      className={
        orientation === 'vertical' ? styles.verticalSash : styles.horizontalSash
      }
      // 화면 읽기 프로그램에 "크기를 나누는 선"이라고 알려준다
      role="separator"
      aria-orientation={orientation}
      // [React] on~ props: 브라우저 이벤트가 생기면 넘긴 함수를 실행한다
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      // 다른 창으로 전환되는 등으로 끌기가 끊겨도 끝난 것으로 본다
      onPointerCancel={handlePointerUp}
    />
  )
}
