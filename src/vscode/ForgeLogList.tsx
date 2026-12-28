import { useEffect, useRef } from 'react'
import type { ForgeLogEntry } from '../domains/game/forge/useForge'
import { toLogLine } from './forgeNotebookText'
import styles from './ForgeNotebook.module.css'

// 학습 로그 (#212): 버튼을 누른 결과가 한 줄씩 쌓인다. 탭의 강화 셀과 작은 창이 같이 쓴다 (#252)
export function ForgeLogList({ logs }: { logs: ForgeLogEntry[] }) {
  const logRef = useRef<HTMLOListElement>(null)

  // [React] useEffect + [logs]: 로그가 쌓이면 맨 아래 줄이 보이게 스크롤한다
  useEffect(() => {
    const list = logRef.current
    if (list !== null) {
      list.scrollTop = list.scrollHeight
    }
  }, [logs])

  return (
    <ol ref={logRef} className={styles.log}>
      {/* [React] map: 버튼을 누른 결과마다 학습 로그 한 줄. 맨 아래가 최근 */}
      {logs.map((log) => {
        const line = toLogLine(log)
        return (
          <li key={log.id} className={styles[line.tone]}>
            {line.text}
            {line.note !== '' && (
              <span className={styles.note}> # {line.note}</span>
            )}
          </li>
        )
      })}
    </ol>
  )
}
