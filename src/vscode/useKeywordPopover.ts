import { useCallback, useEffect, useRef, useState } from 'react'
import type { HotspotAnchor } from './NewsEditor'

// 창 크기. 화면 끝에 닿지 않게 위치를 정할 때 쓴다
export const POPOVER_WIDTH = 540
export const POPOVER_HEIGHT = 380
// 단어와 창 사이 간격, 창과 화면 끝 사이 최소 간격
const ANCHOR_GAP = 2
const SCREEN_MARGIN = 8
// 변수 이름에 마우스를 이만큼 올려 두면 창을 연다. VS Code editor.hover.delay 기본값과 같은 0.3초
const OPEN_DELAY_MS = 300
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
// - 자리에 0.3초 머무르면 연다. 누르면 바로 연다
// - 자리나 창 밖으로 나가면 0.15초 뒤 닫는다. 그 사이 창 안으로 들어오면 닫지 않는다
// - Esc로 닫는다
export function useKeywordPopover() {
  // [React] useState: 떠 있는 창. undefined면 창이 없다
  const [popover, setPopover] = useState<KeywordPopoverState>()
  // [React] useRef: 열기, 닫기 타이머. 화면에 보일 값이 아니라 ref에 둔다
  const openTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined)
  const closeTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined)
  // [React] useRef: 지금 마우스가 창 위에 있는지. 닫기 예약이 실행되는 순간 한 번 더 확인한다.
  // 클릭으로 연 뒤에는 Monaco의 "에디터에서 나감" 알림이 "창에 들어옴"보다 늦게 와서,
  // 순서만 믿으면 마우스가 창 안에 있는데도 닫힌다
  const isOverPopoverRef = useRef(false)

  const clearTimers = () => {
    clearTimeout(openTimerRef.current)
    clearTimeout(closeTimerRef.current)
  }

  // VSCode hover처럼 단어 바로 아래, 단어 시작과 왼쪽을 맞춰 창을 연다.
  // 아래 공간이 모자라면 단어 위에 띄우고, 오른쪽 끝을 넘으면 왼쪽으로 당긴다
  const openAt = (target: PopoverTarget, anchor: HotspotAnchor) => {
    clearTimeout(openTimerRef.current)
    clearTimeout(closeTimerRef.current)
    const fitsBelow =
      anchor.bottom + ANCHOR_GAP + POPOVER_HEIGHT <=
      window.innerHeight - SCREEN_MARGIN
    const y = fitsBelow
      ? anchor.bottom + ANCHOR_GAP
      : anchor.top - ANCHOR_GAP - POPOVER_HEIGHT
    const x = Math.min(
      anchor.left,
      window.innerWidth - POPOVER_WIDTH - SCREEN_MARGIN,
    )
    setPopover({
      ...target,
      x: Math.max(SCREEN_MARGIN, x),
      y: Math.max(SCREEN_MARGIN, y),
    })
  }

  // [React] useCallback: 그릴 때마다 새 함수를 만들지 않고 같은 함수를 쓴다.
  // 화면(EditorArea)이 "Alt+X를 떼면 닫기" useEffect에서 이 함수를 쓰므로, 함수가 바뀌지 않아야 그때만 실행된다
  const close = useCallback(() => {
    clearTimeout(openTimerRef.current)
    clearTimeout(closeTimerRef.current)
    isOverPopoverRef.current = false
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
    // 자리에 마우스가 들어왔을 때: 0.3초 뒤 연다
    hoverStart: (target: PopoverTarget, anchor: HotspotAnchor) => {
      clearTimers()
      openTimerRef.current = setTimeout(
        () => openAt(target, anchor),
        OPEN_DELAY_MS,
      )
    },
    // 자리를 눌렀을 때: 바로 연다
    clickOpen: openAt,
    // 자리에서 나갔을 때: 열기 예약은 취소하고 잠시 뒤 닫는다. 그때 마우스가 창 위에 있으면 닫지 않는다
    scheduleClose: () => {
      clearTimers()
      closeTimerRef.current = setTimeout(() => {
        if (!isOverPopoverRef.current) {
          setPopover(undefined)
        }
      }, CLOSE_DELAY_MS)
    },
    // 마우스가 창 안에 들어오거나 창 안에서 움직일 때: 창 위에 있다고 적고 닫기 예약을 취소한다
    enterPopover: () => {
      isOverPopoverRef.current = true
      clearTimeout(closeTimerRef.current)
    },
    // 마우스가 창 밖으로 나갔을 때: 창 위에 없다고 적고 잠시 뒤 닫는다
    leavePopover: () => {
      isOverPopoverRef.current = false
      clearTimers()
      closeTimerRef.current = setTimeout(
        () => setPopover(undefined),
        CLOSE_DELAY_MS,
      )
    },
    close,
  }
}
