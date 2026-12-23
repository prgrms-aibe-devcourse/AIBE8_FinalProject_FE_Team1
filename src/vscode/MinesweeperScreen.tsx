import type { MouseEvent } from 'react'
import { toElapsedText } from '../domains/game/arcade/arcadeRecord'
import {
  MINESWEEPER_LEVELS,
  type CellPosition,
  type MineCell,
} from '../domains/game/arcade/minesweeper'
import { useMinesweeper } from '../domains/game/arcade/useMinesweeper'
import { ArcadeRecordCard } from './ArcadeRecordCard'
import styles from './MinesweeperScreen.module.css'

// 숫자 칸의 글자 색 클래스. 윈도우 지뢰찾기처럼 숫자마다 색이 다르다 (1 → n1 … 8 → n8)
const NUMBER_CLASSES = [
  '',
  styles.n1,
  styles.n2,
  styles.n3,
  styles.n4,
  styles.n5,
  styles.n6,
  styles.n7,
  styles.n8,
]

// 칸 하나의 모양 클래스: 안 연 칸 / 연 칸 / 터진 지뢰
function toCellClass(cell: MineCell) {
  if (!cell.isOpen) {
    return `${styles.cell} ${styles.closed}`
  }
  if (cell.isMine) {
    return `${styles.cell} ${styles.mine}`
  }
  return `${styles.cell} ${styles.open} ${NUMBER_CLASSES[cell.adjacentMines]}`
}

// 칸 안에 그릴 것: 깃발 / 지뢰(버그 아이콘) / 숫자 / 빈칸
function CellContent({ cell }: { cell: MineCell }) {
  if (!cell.isOpen) {
    return cell.isFlagged ? <i className="codicon codicon-flag" /> : null
  }
  if (cell.isMine) {
    return <i className="codicon codicon-bug" />
  }
  return cell.adjacentMines === 0 ? null : <>{cell.adjacentMines}</>
}

// 판 위 한 줄 안내: 시작 전 / 진행 중 / 깸 / 짐
const PHASE_TEXT = {
  ready: '아무 칸이나 눌러 시작하세요. 첫 칸과 그 둘레에는 지뢰가 없습니다.',
  playing:
    '왼쪽 클릭: 열기 · 오른쪽 클릭: 깃발 · 숫자 칸 클릭: 둘레 한 번에 열기',
  won: '모든 버그를 피했습니다!',
  lost: '버그를 밟았습니다.',
}

// 지뢰찾기 화면. 웹 페이지 탭과 작은 창에 들어간다. 지뢰는 버그 아이콘으로 그린다.
// 위: 난이도 · 남은 지뢰 · 시간 · 새 판 / 가운데: 판 / 오른쪽(좁으면 아래): 그 난이도의 내 기록
export function MinesweeperScreen() {
  const minesweeper = useMinesweeper()
  const { level, board, phase } = minesweeper

  // [React] onContextMenu: 오른쪽 클릭. 브라우저 메뉴 대신 깃발을 꽂는다
  const handleContextMenu = (
    event: MouseEvent<HTMLButtonElement>,
    position: CellPosition,
  ) => {
    event.preventDefault()
    minesweeper.flag(position)
  }

  return (
    <div className={styles.minesweeperScreen}>
      <div className={styles.content}>
        <header className={styles.header}>
          <h1 className={styles.title}>지뢰찾기</h1>
          <p className={styles.description}>
            버그가 숨은 칸을 피해 나머지 칸을 모두 여세요. 난이도마다 가장 빨리
            깬 기록이 남습니다.
          </p>
        </header>
        <div className={styles.layout}>
          <section className={styles.main}>
            <div className={styles.toolbar}>
              <div className={styles.levels}>
                {/* [React] map: 난이도 버튼을 하나씩 그린다. 누르면 그 난이도로 새 판을 깐다 */}
                {MINESWEEPER_LEVELS.map((each) => (
                  <button
                    key={each.game}
                    type="button"
                    className={
                      each.game === level.game
                        ? `${styles.level} ${styles.selected}`
                        : styles.level
                    }
                    onClick={() => minesweeper.restart(each)}
                  >
                    {each.label}
                  </button>
                ))}
              </div>
              <span className={styles.counter} title="남은 버그 수">
                <i className="codicon codicon-bug" /> {minesweeper.minesLeft}
              </span>
              <span className={styles.counter} title="걸린 시간">
                <i className="codicon codicon-clock" />{' '}
                {toElapsedText(minesweeper.elapsedMs)}
              </span>
              <button
                type="button"
                className={styles.restart}
                title="새 판"
                aria-label="새 판"
                onClick={() => minesweeper.restart()}
              >
                <i className="codicon codicon-debug-restart" />
              </button>
            </div>
            <p
              className={
                phase === 'won'
                  ? styles.won
                  : phase === 'lost'
                    ? styles.lost
                    : styles.guide
              }
            >
              {PHASE_TEXT[phase]}
              {/* [React] 조건 && 화면: 진 판은 몇 칸을 열었는지 덧붙인다 */}
              {phase === 'lost' &&
                ` (${minesweeper.openedCount} / ${minesweeper.safeCellCount}칸)`}
            </p>
            {/* 판이 칸보다 넓으면(고급을 작은 창에서) 판만 가로로 밀어 본다 */}
            <div className={styles.boardScroll}>
              <div
                className={styles.board}
                // [React] style: 난이도마다 가로 칸 수가 달라서 격자 열 수를 여기서 정한다
                style={{
                  gridTemplateColumns: `repeat(${level.cols}, var(--cell-size))`,
                }}
              >
                {/* [React] map 두 번: 줄마다, 그 줄의 칸마다 버튼을 그린다. key는 줄·칸 번호 */}
                {board.map((cells, row) =>
                  cells.map((cell, col) => (
                    <button
                      key={`${row}-${col}`}
                      type="button"
                      className={toCellClass(cell)}
                      aria-label={`${row + 1}행 ${col + 1}열`}
                      onClick={() => minesweeper.open({ row, col })}
                      onContextMenu={(event) =>
                        handleContextMenu(event, { row, col })
                      }
                    >
                      <CellContent cell={cell} />
                    </button>
                  )),
                )}
              </div>
            </div>
          </section>
          <aside className={styles.side}>
            <ArcadeRecordCard
              status={minesweeper.records.status}
              record={minesweeper.records.record}
              scoreUnit="칸"
              saveResult={minesweeper.saveResult}
            />
          </aside>
        </div>
      </div>
    </div>
  )
}
