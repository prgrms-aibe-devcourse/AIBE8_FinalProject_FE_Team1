import { useState } from 'react'

// 열려 있는 터미널 번호들과 지금 보는 터미널. VSCode 화면의 패널과 IntelliJ 화면의 Terminal 창이 같이 쓴다.
// onCloseLast: 마지막 하나를 끝냈을 때 부른다. 창도 닫는다 (VSCode, IntelliJ와 같다)
export function useTerminals(onCloseLast: () => void) {
  // [React] useState: 번호는 1부터 하나씩 늘린다
  const [terminalIds, setTerminalIds] = useState([1])
  const [activeTerminalId, setActiveTerminalId] = useState(1)

  const addTerminal = () => {
    const newId = Math.max(...terminalIds) + 1
    setTerminalIds([...terminalIds, newId])
    setActiveTerminalId(newId)
  }

  const killTerminal = (id: number) => {
    const remainingIds = terminalIds.filter((terminalId) => terminalId !== id)
    const lastId = remainingIds.at(-1)
    if (lastId === undefined) {
      onCloseLast()
      return
    }
    setTerminalIds(remainingIds)
    if (id === activeTerminalId) {
      setActiveTerminalId(lastId)
    }
  }

  return {
    terminalIds,
    activeTerminalId,
    selectTerminal: setActiveTerminalId,
    addTerminal,
    killTerminal,
  }
}
