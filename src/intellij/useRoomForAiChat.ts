import { useLayoutEffect, useRef } from 'react'
import type { WorkbenchState } from '../vscode/useWorkbench'

// 에디터가 이보다 좁아지면(px) 거의 안 보이는 것으로 본다
const MIN_EDITOR_WIDTH_PX = 200

// AI Chat 창을 열 때 에디터 자리가 거의 남지 않으면 왼쪽 창(Project나 Commit)을 닫는다.
// 돌려주는 ref는 왼쪽 창, 에디터, AI Chat 창이 나란히 있는 칸에 붙인다
export function useRoomForAiChat({
  layout,
  sideBarWidth,
  secondarySideBarWidth,
}: WorkbenchState) {
  const { isSideBarVisible, isSecondarySideBarVisible, toggleSideBar } = layout
  // [React] useRef: 화면의 요소를 직접 가리킨다. 칸의 너비를 재는 데 쓴다
  const rowRef = useRef<HTMLDivElement>(null)
  // 앞에서 그렸을 때 AI Chat 창이 열려 있었는지. 여는 순간에만 재려고 기억한다
  const wasChatOpenRef = useRef(isSecondarySideBarVisible)

  // [React] useLayoutEffect: 화면을 바꾼 직후, 눈에 보이기 전에 실행된다. 좁아진 에디터가 잠깐 보이지 않는다
  useLayoutEffect(() => {
    const isChatJustOpened =
      isSecondarySideBarVisible && !wasChatOpenRef.current
    wasChatOpenRef.current = isSecondarySideBarVisible
    if (!isChatJustOpened || !isSideBarVisible || rowRef.current === null) {
      return
    }
    const editorWidth =
      rowRef.current.clientWidth -
      sideBarWidth.size -
      secondarySideBarWidth.size
    if (editorWidth < MIN_EDITOR_WIDTH_PX) {
      toggleSideBar()
    }
  })

  return rowRef
}
