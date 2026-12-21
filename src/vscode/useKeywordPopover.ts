import { useCallback, useEffect, useRef, useState } from 'react'

// 창 크기. 화면 끝에 닿지 않게 위치를 정할 때 쓴다
export const POPOVER_WIDTH = 540
export const POPOVER_HEIGHT = 380
// 변수 이름에 마우스를 이만큼 올려 두면 창을 연다
const OPEN_DELAY_MS = 1000
// 변수 이름이나 창 밖으로 나가면 이만큼 뒤에 닫는다. 그 사이에 창 안으로 들어오면 닫지 않는다
const CLOSE_DELAY_MS = 150

// 떠 있는 창 하나: 어느 키워드의 창인지와 화면 위치
export type KeywordPopoverState = {
  keywordId: number
  word: string
  // 이 키워드의 글 전체 수 (제목 줄에 보인다)
  totalCount: number
  x: number
  y: number
}

type PopoverTarget = Omit<KeywordPopoverState, 'x' | 'y'>

// 변수 이름에 마우스를 올리면 뜨는 창의 열고 닫는 시점 (VSCode hover처럼).
// - 자리에 1초 머무르면 연다. 누르면 바로 연다
// - 자리나 창 밖으로 나가면 0.15초 뒤 닫는다. 그 사이 창 안으로 들어오면 닫지 않는다
// - Esc로 닫는다
export function useKeywordPopover() {
  // [React] useState: 떠 있는 창. undefined면 창이 없다
  const [popover, setPopover] = useState<KeywordPopoverState>()
  // [React] useRef: 열기, 닫기 타이머. 화면에 보일 값이 아니라 ref에 둔다
  const openTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined)
  const closeTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined)

  const clearTimers = () => {
    clearTimeout(openTimerRef.current)
    clearTimeout(closeTimerRef.current)
  }

  // 마우스 위치 바로 아래에 창을 연다. 화면 오른쪽, 아래 끝을 넘지 않게 당긴다
  const openAt = (target: PopoverTarget, clientX: number, clientY: number) => {
    clearTimers()
    const x = Math.min(clientX + 8, window.innerWidth - POPOVER_WIDTH - 16)
    const y = Math.min(clientY + 10, window.innerHeight - POPOVER_HEIGHT - 16)
    setPopover({ ...target, x: Math.max(12, x), y: Math.max(12, y) })
  }

  // [React] useCallback: 그릴 때마다 새 함수를 만들지 않고 같은 함수를 쓴다.
  // 화면(EditorArea)이 "Z를 떼면 닫기" useEffect에서 이 함수를 쓰므로, 함수가 바뀌지 않아야 그때만 실행된다
  const close = useCallback(() => {
    clearTimeout(openTimerRef.current)
    clearTimeout(closeTimerRef.current)
    setPopover(undefined)
  }, [])

  // [React] useEffect + []: 화면이 사라질 때 남은 타이머를 지운다
  useEffect(() => () => clearTimers(), [])

  // [React] useEffect + [popover]: 창이 떠 있는 동안만 Esc를 듣는다
  useEffect(() => {
    if (popover === undefined) {
      return
    }
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        close()
      }
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [popover, close])

  return {
    popover,
    // 자리에 마우스가 들어왔을 때: 1초 뒤 연다
    hoverStart: (target: PopoverTarget, clientX: number, clientY: number) => {
      clearTimers()
      openTimerRef.current = setTimeout(
        () => openAt(target, clientX, clientY),
        OPEN_DELAY_MS,
      )
    },
    // 자리를 눌렀을 때: 바로 연다
    clickOpen: openAt,
    // 자리나 창 밖으로 나갔을 때: 열기 예약은 취소하고 잠시 뒤 닫는다
    scheduleClose: () => {
      clearTimers()
      closeTimerRef.current = setTimeout(
        () => setPopover(undefined),
        CLOSE_DELAY_MS,
      )
    },
    // 창 안으로 들어왔을 때: 닫기 예약을 취소한다
    cancelClose: () => clearTimeout(closeTimerRef.current),
    close,
  }
}
