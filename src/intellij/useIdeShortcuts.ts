import { useEffect, useRef } from 'react'
import type { WorkbenchState } from '../vscode/useWorkbench'

// Shift를 두 번 누른 것으로 보는 최대 간격
const DOUBLE_SHIFT_MS = 300

// IntelliJ 화면에만 있는 단축키. ⌘B, ⌘J, ⌘P 같은 나머지는 VSCode 화면과 같이 쓴다 (useWorkbenchLayout.ts).
// - Shift 두 번: 전체 검색(Search Everywhere)
// - Option(Alt)+F12: 터미널 열고 닫기
export function useIdeShortcuts(layout: WorkbenchState['layout']) {
  const { openCommandPalette, selectPanelTool } = layout
  // [React] useRef: 값이 바뀌어도 화면을 다시 그리지 않는 상자. 늘 가장 최근의 함수를 담아 둔다
  const actionsRef = useRef({ openCommandPalette, selectPanelTool })
  // [React] useEffect: 화면을 그린 뒤 실행된다. 창을 여닫을 때마다 새로 만들어지는 함수로 바꿔 담는다
  useEffect(() => {
    actionsRef.current = { openCommandPalette, selectPanelTool }
  }, [openCommandPalette, selectPanelTool])

  // [React] []: 화면이 처음 나타날 때 한 번 등록하고, 사라질 때 return 함수로 지운다
  useEffect(() => {
    // 앞에서 Shift만 눌렀던 시각. 다른 키를 누르면 지워서, 대문자를 이어 칠 때 열리지 않게 한다
    let lastShiftTime = Number.NEGATIVE_INFINITY

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.altKey && event.code === 'F12') {
        // 에디터의 Alt+F12(정의 미리 보기)나 터미널 입력으로 전달되지 않게 여기서 끝낸다
        event.preventDefault()
        event.stopPropagation()
        actionsRef.current.selectPanelTool('terminal')
        return
      }
      if (event.key !== 'Shift') {
        lastShiftTime = Number.NEGATIVE_INFINITY
        return
      }
      // 누르고 있는 동안 반복해서 오는 이벤트는 세지 않는다
      if (event.repeat) {
        return
      }
      if (event.timeStamp - lastShiftTime <= DOUBLE_SHIFT_MS) {
        lastShiftTime = Number.NEGATIVE_INFINITY
        actionsRef.current.openCommandPalette()
        return
      }
      lastShiftTime = event.timeStamp
    }

    // Shift를 누른 채 마우스로 고르는 동작은 두 번 누르기로 세지 않는다
    const forgetShift = () => {
      lastShiftTime = Number.NEGATIVE_INFINITY
    }

    // true(capture): 에디터와 터미널이 키를 먼저 처리해 버리기 전에 받는다
    window.addEventListener('keydown', handleKeyDown, true)
    window.addEventListener('mousedown', forgetShift, true)
    return () => {
      window.removeEventListener('keydown', handleKeyDown, true)
      window.removeEventListener('mousedown', forgetShift, true)
    }
  }, [])
}
