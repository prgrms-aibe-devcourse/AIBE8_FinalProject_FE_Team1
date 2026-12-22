import type { ArcadeGame } from '../../../api/arcade'

// 지뢰찾기 판 계산. 화면과 상관없이 판을 만들고 칸을 여는 규칙만 둔다.
// 판은 바꾸지 않고 늘 새 판을 돌려준다 (React가 바뀐 것을 알아채고 다시 그리게)

// 난이도. 크기와 지뢰 수는 윈도우 지뢰찾기와 같다.
// 서버 ArcadeGame의 지뢰찾기 최고 점수(maxScore = 가로 × 세로 - 지뢰)와 같아야 한다
export type MinesweeperLevel = {
  game: ArcadeGame
  label: string
  rows: number
  cols: number
  mines: number
}

export const MINESWEEPER_LEVELS: MinesweeperLevel[] = [
  { game: 'MINESWEEPER_BEGINNER', label: '초급', rows: 9, cols: 9, mines: 10 },
  {
    game: 'MINESWEEPER_INTERMEDIATE',
    label: '중급',
    rows: 16,
    cols: 16,
    mines: 40,
  },
  { game: 'MINESWEEPER_EXPERT', label: '고급', rows: 16, cols: 30, mines: 99 },
]

// 칸 하나. adjacentMines: 둘레 8칸의 지뢰 수
export type MineCell = {
  isMine: boolean
  isOpen: boolean
  isFlagged: boolean
  adjacentMines: number
}

export type MineBoard = MineCell[][]

// 판 위의 한 칸. row는 위에서부터, col은 왼쪽부터 0
export type CellPosition = {
  row: number
  col: number
}

// 지뢰가 없는 칸 수. 이만큼 열면 깬다 (서버에 보내는 점수의 최댓값)
export function toSafeCellCount(level: MinesweeperLevel) {
  return level.rows * level.cols - level.mines
}

// 지뢰를 아직 묻지 않은 빈 판. 첫 칸을 연 뒤에 지뢰를 묻는다 (placeMines)
export function createEmptyBoard(level: MinesweeperLevel): MineBoard {
  return Array.from({ length: level.rows }, () =>
    Array.from({ length: level.cols }, () => ({
      isMine: false,
      isOpen: false,
      isFlagged: false,
      adjacentMines: 0,
    })),
  )
}

// 둘레 8칸 중 판 안에 있는 칸
function toNeighbors(board: MineBoard, { row, col }: CellPosition) {
  const neighbors: CellPosition[] = []
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      const next = { row: row + dr, col: col + dc }
      const isSelf = dr === 0 && dc === 0
      const isInside =
        next.row >= 0 &&
        next.row < board.length &&
        next.col >= 0 &&
        next.col < board[0].length
      if (!isSelf && isInside) {
        neighbors.push(next)
      }
    }
  }
  return neighbors
}

// 판을 칸까지 복사한다. 복사본은 마음껏 바꿔도 원래 판(화면에 그려진 판)은 그대로다
function copyBoard(board: MineBoard): MineBoard {
  return board.map((cells) => cells.map((cell) => ({ ...cell })))
}

// 첫 칸(safe)과 그 둘레에는 지뢰를 묻지 않는다. 그래서 첫 칸은 늘 0이 나와 주변이 넓게 열린다
export function placeMines(
  board: MineBoard,
  level: MinesweeperLevel,
  safe: CellPosition,
): MineBoard {
  const placed = copyBoard(board)
  const safeKeys = new Set(
    [safe, ...toNeighbors(board, safe)].map(({ row, col }) => `${row},${col}`),
  )
  const candidates: CellPosition[] = []
  placed.forEach((cells, row) =>
    cells.forEach((_, col) => {
      if (!safeKeys.has(`${row},${col}`)) {
        candidates.push({ row, col })
      }
    }),
  )
  // 후보 중 지뢰 수만큼 무작위로 고른다 (앞에서부터 하나씩 남은 자리와 바꾸는 부분 섞기)
  for (let i = 0; i < level.mines; i++) {
    const j = i + Math.floor(Math.random() * (candidates.length - i))
    ;[candidates[i], candidates[j]] = [candidates[j], candidates[i]]
    const { row, col } = candidates[i]
    placed[row][col].isMine = true
  }
  placed.forEach((cells, row) =>
    cells.forEach((cell, col) => {
      cell.adjacentMines = toNeighbors(placed, { row, col }).filter(
        (next) => placed[next.row][next.col].isMine,
      ).length
    }),
  )
  return placed
}

// 칸 하나를 연다. 둘레에 지뢰가 없는 칸(0)이면 둘레도 이어서 연다. 깃발 칸과 이미 연 칸은 그대로 둔다
export function openCell(board: MineBoard, start: CellPosition): MineBoard {
  const opened = copyBoard(board)
  const stack = [start]
  while (stack.length > 0) {
    const position = stack.pop()
    if (position === undefined) {
      break
    }
    const cell = opened[position.row][position.col]
    if (cell.isOpen || cell.isFlagged) {
      continue
    }
    cell.isOpen = true
    if (!cell.isMine && cell.adjacentMines === 0) {
      stack.push(...toNeighbors(opened, position))
    }
  }
  return opened
}

// 이미 연 숫자 칸을 누르면, 둘레의 깃발 수가 숫자와 같을 때 깃발 없는 둘레를 한 번에 연다 (코딩)
export function openNeighbors(
  board: MineBoard,
  position: CellPosition,
): MineBoard {
  const cell = board[position.row][position.col]
  const neighbors = toNeighbors(board, position)
  const flagCount = neighbors.filter(
    ({ row, col }) => board[row][col].isFlagged,
  ).length
  if (
    !cell.isOpen ||
    cell.adjacentMines === 0 ||
    flagCount !== cell.adjacentMines
  ) {
    return board
  }
  return neighbors.reduce((current, next) => openCell(current, next), board)
}

// 열지 않은 칸의 깃발을 꽂거나 뽑는다
export function toggleFlag(board: MineBoard, { row, col }: CellPosition) {
  if (board[row][col].isOpen) {
    return board
  }
  const flagged = copyBoard(board)
  flagged[row][col].isFlagged = !flagged[row][col].isFlagged
  return flagged
}

// 지뢰가 없는데 연 칸 수 (서버에 보내는 점수)
export function countOpenedSafeCells(board: MineBoard) {
  return board.flat().filter((cell) => cell.isOpen && !cell.isMine).length
}

export function countFlags(board: MineBoard) {
  return board.flat().filter((cell) => cell.isFlagged).length
}

// 지뢰를 연 칸이 있는지 (진 판)
export function hasOpenedMine(board: MineBoard) {
  return board.flat().some((cell) => cell.isOpen && cell.isMine)
}

// 진 판에서 모든 지뢰를 보여 준다
export function revealMines(board: MineBoard): MineBoard {
  return board.map((cells) =>
    cells.map((cell) => (cell.isMine ? { ...cell, isOpen: true } : cell)),
  )
}
