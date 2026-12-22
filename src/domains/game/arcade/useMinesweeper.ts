import { useState } from 'react'
import {
  countFlags,
  countOpenedSafeCells,
  createEmptyBoard,
  hasOpenedMine,
  MINESWEEPER_LEVELS,
  openCell,
  openNeighbors,
  placeMines,
  revealMines,
  toggleFlag,
  toSafeCellCount,
  type CellPosition,
  type MineBoard,
  type MinesweeperLevel,
} from './minesweeper'
import { useArcadeRecords, type ArcadeSaveResult } from './useArcadeRecords'
import { useStopwatch } from './useStopwatch'

// 판 단계: 첫 칸을 열기 전 / 여는 중 / 깸 / 지뢰를 엶
export type MinesweeperPhase = 'ready' | 'playing' | 'won' | 'lost'

// 지뢰찾기 한 판의 진행. 첫 칸을 열면 지뢰를 묻고 시간을 재기 시작한다.
// 지뢰가 없는 칸을 다 열면 깨고, 지뢰를 열면 진다. 어느 쪽이든 끝난 순간 연 칸 수와 시간을 기록으로 남긴다
export function useMinesweeper() {
  // [React] useState: 화면에 보일 값. 바뀌면 지뢰찾기 화면이 다시 그려진다
  const [level, setLevel] = useState<MinesweeperLevel>(MINESWEEPER_LEVELS[0])
  const [board, setBoard] = useState<MineBoard>(() =>
    createEmptyBoard(MINESWEEPER_LEVELS[0]),
  )
  const [phase, setPhase] = useState<MinesweeperPhase>('ready')
  const [startedAt, setStartedAt] = useState<number>()
  const [finishedAt, setFinishedAt] = useState<number>()
  // 끝난 판을 남긴 결과. 남기는 중이거나 끝나기 전이면 undefined
  const [saveResult, setSaveResult] = useState<ArcadeSaveResult>()

  // 난이도가 바뀌면 그 난이도의 기록을 새로 받는다
  const records = useArcadeRecords(level.game)
  const elapsedMs = useStopwatch(startedAt, finishedAt)
  const isOver = phase === 'won' || phase === 'lost'

  // 같은 난이도로(또는 고른 난이도로) 새 판을 깐다
  const restart = (nextLevel: MinesweeperLevel = level) => {
    setLevel(nextLevel)
    setBoard(createEmptyBoard(nextLevel))
    setPhase('ready')
    setStartedAt(undefined)
    setFinishedAt(undefined)
    setSaveResult(undefined)
  }

  // 칸을 연 뒤의 판으로 바꾸고, 끝났으면 기록을 남긴다
  const applyOpened = (opened: MineBoard, openedAt: number, from: number) => {
    if (hasOpenedMine(opened)) {
      finish(revealMines(opened), 'lost', openedAt, from)
      return
    }
    if (countOpenedSafeCells(opened) === toSafeCellCount(level)) {
      finish(opened, 'won', openedAt, from)
      return
    }
    setBoard(opened)
  }

  const finish = (
    finalBoard: MineBoard,
    result: 'won' | 'lost',
    endedAt: number,
    from: number,
  ) => {
    setBoard(finalBoard)
    setPhase(result)
    setFinishedAt(endedAt)
    void records
      .saveRecord(countOpenedSafeCells(finalBoard), Math.max(1, endedAt - from))
      .then(setSaveResult)
  }

  // 칸을 왼쪽 클릭: 첫 칸이면 지뢰를 묻고 시간을 시작한다. 이미 연 숫자 칸이면 둘레를 한 번에 연다
  const open = (position: CellPosition) => {
    if (isOver) {
      return
    }
    const now = Date.now()
    if (phase === 'ready') {
      const placed = placeMines(board, level, position)
      setPhase('playing')
      setStartedAt(now)
      applyOpened(openCell(placed, position), now, now)
      return
    }
    const cell = board[position.row][position.col]
    const opened = cell.isOpen
      ? openNeighbors(board, position)
      : openCell(board, position)
    applyOpened(opened, now, startedAt ?? now)
  }

  // 칸을 오른쪽 클릭: 깃발을 꽂거나 뽑는다. 첫 칸을 열기 전에도 꽂을 수 있다
  const flag = (position: CellPosition) => {
    if (isOver) {
      return
    }
    setBoard(toggleFlag(board, position))
  }

  return {
    level,
    board,
    phase,
    elapsedMs,
    // 남은 지뢰 수 (지뢰 수 - 꽂은 깃발). 깃발을 더 꽂으면 음수가 된다
    minesLeft: level.mines - countFlags(board),
    openedCount: countOpenedSafeCells(board),
    safeCellCount: toSafeCellCount(level),
    saveResult,
    records,
    restart,
    open,
    flag,
  }
}

export type Minesweeper = ReturnType<typeof useMinesweeper>
