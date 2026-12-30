import { useCallback, useState } from 'react'

// 터미널을 열면 바로 입력할 수 있게 포커스를 옮길지 정한다.
// 버튼, 단축키, 메뉴 어디로 열어도 같다. 설정 창이 떠 있는 동안 열리거나(Reset Layout)
// 폴더 구조 테마가 바뀌어 새로 만들어진 터미널에는 포커스를 옮기지 않는다
export function useTerminalFocus(
  isTerminalOpen: boolean,
  isModalOpen: boolean,
) {
  // [React] useState: 앞에서 그릴 때 터미널이 열려 있었는지와, 포커스를 옮겨야 하는지를 기억한다
  const [wasTerminalOpen, setWasTerminalOpen] = useState(isTerminalOpen)
  const [shouldFocus, setShouldFocus] = useState(false)

  // [React] 그리는 도중에 state를 바꾸면 React가 바뀐 값으로 바로 다시 그린다.
  // 닫혀 있다가 열린 순간에만 shouldFocus가 true가 된다
  if (isTerminalOpen !== wasTerminalOpen) {
    setWasTerminalOpen(isTerminalOpen)
    setShouldFocus(isTerminalOpen && !isModalOpen)
  }

  // [React] useCallback: 다시 그려도 같은 함수를 넘겨, 터미널의 effect가 매번 다시 실행되지 않게 한다
  const handleFocused = useCallback(() => setShouldFocus(false), [])

  return { shouldFocus, handleFocused }
}
