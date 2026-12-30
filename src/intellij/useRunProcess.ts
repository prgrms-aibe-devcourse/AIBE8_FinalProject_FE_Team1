import { useEffect, useState } from 'react'
import type { FolderStructureTheme } from '../vscode/workspaceLayout'
import { createRunLog, EXIT_LINES, type RunLogEntry } from './runLogs'

// 실행 한 번. 실행이나 재시작을 누를 때마다 새로 만든다
type Run = { theme: FolderStructureTheme; log: RunLogEntry[] }

// 실행 버튼의 상태와 Run 창의 로그. 도구 줄, 왼쪽 Run 버튼, Run 창이 같이 쓴다.
// 화면만 그렇게 보이는 기능이라 실제로 실행되는 것은 없고, 새로고침하거나 VSCode 화면에 다녀오면 꺼진 상태로 시작한다
export function useRunProcess(theme: FolderStructureTheme) {
  // [React] useState: 마지막 실행. 한 번도 실행하지 않았으면 undefined
  const [run, setRun] = useState<Run>()
  const [isRunning, setIsRunning] = useState(false)
  // 로그 중 지금까지 나온 줄 수. 하나 늘 때마다 Run 창에 한 줄이 더 보인다
  const [shownCount, setShownCount] = useState(0)

  // [React] 그리는 도중에 state를 바꾸면 React가 바뀐 값으로 바로 다시 그린다.
  // 폴더 구조 테마를 바꾸면 다른 프로젝트를 연 것이므로 꺼진 상태로 돌아가고 로그를 비운다
  if (run !== undefined && run.theme !== theme) {
    setRun(undefined)
    setIsRunning(false)
  }

  // [React] useEffect + [run, isRunning]: 실행하면 줄마다 타이머를 건다.
  // return 함수는 정지, 재시작, 테마 변경, 화면을 떠날 때 실행되어 남은 타이머를 모두 지운다.
  // 타이머를 거는 곳이 여기 하나라서 앞 실행의 로그가 섞이지 않는다
  useEffect(() => {
    if (run === undefined || !isRunning) {
      return
    }
    const timers = run.log.map(({ delayMs }, index) =>
      setTimeout(() => setShownCount(index + 1), delayMs),
    )
    return () => timers.forEach(clearTimeout)
  }, [run, isRunning])

  // 실행과 재시작. 로그를 지우고 처음부터 다시 나온다
  const start = () => {
    const startInfo = { startedAt: new Date(), pid: createPid() }
    setRun({ theme, log: createRunLog(theme, startInfo) })
    setShownCount(0)
    setIsRunning(true)
  }

  const shownLines = run?.log.slice(0, shownCount).map(({ line }) => line) ?? []

  return {
    isRunning,
    // 한 번이라도 실행했는지. 아니면 Run 창에 안내를 보여 준다
    hasRun: run !== undefined,
    // Run 창에 보일 줄. 정지했으면 끝났다는 줄이 붙는다
    lines:
      run !== undefined && !isRunning
        ? [...shownLines, ...EXIT_LINES]
        : shownLines,
    start,
    stop: () => setIsRunning(false),
  }
}

export type RunProcess = ReturnType<typeof useRunProcess>

// 진짜처럼 보이는 다섯 자리 프로세스 번호
function createPid(): number {
  return 10_000 + Math.floor(Math.random() * 80_000)
}
