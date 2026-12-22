import type { ReactNode } from 'react'
import styles from './NotebookCell.module.css'

type NotebookCellProps = {
  // 왼쪽 실행 번호 [3]. 실행 중이면 '*', 실행 전이면 undefined(빈 [ ])
  count?: number | '*'
  // 위쪽 코드 칸. ForgeScreen이 색을 입힌 코드(Code 부품)를 넘긴다
  source: ReactNode
  // 아래 출력 칸 (표, 그림, 버튼, 로그)
  children?: ReactNode
  // 왼쪽 ▷ 버튼을 누르면 실행할 일. 없으면 ▷ 버튼을 그리지 않는다
  onRun?: () => void
  // 파란 세로줄로 "지금 보고 있는 셀" 표시
  isFocused?: boolean
}

// Jupyter 노트북 셀 하나의 모양 (#212). 왼쪽: [번호]와 ▷ 실행 버튼 / 오른쪽: 코드 칸과 그 아래 출력 칸.
// 천년의 대장간 노트북(ForgeScreen)이 셀마다 쓴다. 내용은 모르고 모양만 맡는다
export function NotebookCell({
  count,
  source,
  children,
  onRun,
  isFocused = false,
}: NotebookCellProps) {
  return (
    <div className={`${styles.cell} ${isFocused ? styles.focused : ''}`}>
      <div className={styles.gutter}>
        <span className={styles.count}>[{count ?? ' '}]</span>
        {/* [React] &&: 실행할 일이 있는 셀에만 ▷ 버튼 */}
        {onRun !== undefined && (
          <button
            type="button"
            className={styles.run}
            title="Run Cell"
            aria-label="Run Cell"
            onClick={onRun}
          >
            <i className="codicon codicon-play" />
          </button>
        )}
      </div>
      <div className={styles.body}>
        <pre className={styles.source}>{source}</pre>
        {/* [React] &&: 출력이 있을 때만 출력 칸 */}
        {children !== undefined && (
          <div className={styles.output}>{children}</div>
        )}
      </div>
    </div>
  )
}

// 글로 된 셀 (Markdown 셀). 번호 없이 제목과 설명만
export function NotebookMarkdown({ children }: { children: ReactNode }) {
  return (
    <div className={styles.cell}>
      <div className={styles.gutter} />
      <div className={styles.markdown}>{children}</div>
    </div>
  )
}

// 코드 칸 안의 색. VSCode Dark+ 테마의 파이썬 색과 같다
// - kw: 키워드, fn: 함수, str: 글자, num: 숫자, var: 변수, cm: 주석
type CodeTone = 'kw' | 'fn' | 'str' | 'num' | 'var' | 'cm'

export function Code({
  tone,
  children,
}: {
  tone: CodeTone
  children: ReactNode
}) {
  return <span className={styles[tone]}>{children}</span>
}
