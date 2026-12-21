import { useState, type MouseEvent } from 'react'
import type { OmokGame, Position } from '../api/game'
import styles from './OmokBoard.module.css'

// SVG 좌표로 칸 간격 40, 가장자리 여백 44 (좌표 글자 자리).
// 실제 화면 크기는 viewBox 덕분에 칸에 맞춰 저절로 커지고 줄어든다
const GAP = 40
const PADDING = 44
const STONE_RADIUS = GAP * 0.45
// 판 위의 작은 점 5개 (화점)
const STAR_POINTS: Position[] = [
  { row: 3, col: 3 },
  { row: 3, col: 11 },
  { row: 7, col: 7 },
  { row: 11, col: 3 },
  { row: 11, col: 11 },
]
// 가로 좌표 이름. 세로는 아래에서부터 1~15
const COLUMN_NAMES = 'ABCDEFGHIJKLMNO'

// [React] props: 부모(OmokScreen)가 넘겨주는 값
type OmokBoardProps = {
  // 서버가 준 판 전체. 이것만 보고 그린다
  game: OmokGame
  // 돌 위에 몇 번째 수인지 보여 줄지 (마지막 수는 빨간 숫자)
  showsMoveNumbers: boolean
  // 빈 교차점을 누르면 그 자리를 알려 준다
  onPlace: (position: Position) => void
  // 지금 내가 둘 수 있는지 (대전에서 내 차례). 아니면 미리 보이는 돌을 그리지 않는다
  canPlace: boolean
}

// 칸 번호 → SVG 좌표
function toSvg(index: number) {
  return PADDING + GAP * index
}

// 0부터 count-1까지의 숫자 배열. 줄·좌표 글자를 map으로 그릴 때 쓴다
function range(count: number) {
  return Array.from({ length: count }, (_, index) => index)
}

// 오목 바둑판 (#147). 줄 → 좌표 → 화점 → 돌 → 마지막 수 → 이긴 줄 → 미리 보이는 돌 순서로 겹쳐 그린다
export function OmokBoard({
  game,
  showsMoveNumbers,
  onPlace,
  canPlace,
}: OmokBoardProps) {
  // [React] useState: 마우스가 올라간 교차점. 그 자리에 반투명 돌(미리 보이는 돌)을 그린다
  const [hover, setHover] = useState<Position>()

  const { size } = game
  const fullSize = PADDING * 2 + GAP * (size - 1)
  const lineEnd = toSvg(size - 1)
  const isPlaying = game.status === 'PLAYING'
  const lastIndex = game.moves.length - 1
  // 미리 보이는 돌은 내 차례이고 빈 칸일 때만 (색은 지금 차례 = 내 색)
  const showsHover =
    hover !== undefined && canPlace && game.board[hover.row][hover.col] === null

  // 마우스 위치에서 가장 가까운 교차점. 판 밖이면 undefined.
  // 화면 크기와 SVG 좌표 크기가 달라서 비율(scale)을 곱해 SVG 좌표로 바꾼 뒤 칸 간격으로 나눠 반올림한다
  const findPosition = (event: MouseEvent<SVGSVGElement>) => {
    const rect = event.currentTarget.getBoundingClientRect()
    const scale = fullSize / rect.width
    const col = Math.round(
      ((event.clientX - rect.left) * scale - PADDING) / GAP,
    )
    const row = Math.round(((event.clientY - rect.top) * scale - PADDING) / GAP)
    if (row < 0 || col < 0 || row >= size || col >= size) {
      return undefined
    }
    return { row, col }
  }

  const handleClick = (event: MouseEvent<SVGSVGElement>) => {
    const position = findPosition(event)
    if (position !== undefined) {
      onPlace(position)
    }
  }

  return (
    <svg
      className={`${styles.board} ${isPlaying ? '' : styles.over}`}
      viewBox={`0 0 ${fullSize} ${fullSize}`}
      role="img"
      aria-label="오목 판"
      onClick={handleClick}
      onMouseMove={(event) => setHover(findPosition(event))}
      onMouseLeave={() => setHover(undefined)}
    >
      {/* 돌 색: 가운데가 밝은 원형 그라데이션으로 둥근 느낌, 그림자 */}
      <defs>
        <radialGradient id="omok-black" cx="35%" cy="35%">
          <stop offset="0" stopColor="#666" />
          <stop offset="1" stopColor="#111" />
        </radialGradient>
        <radialGradient id="omok-white" cx="35%" cy="35%">
          <stop offset="0" stopColor="#fff" />
          <stop offset="1" stopColor="#cfcfcf" />
        </radialGradient>
        <filter id="omok-shadow" x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow dx="1.5" dy="2" stdDeviation="1.5" floodOpacity=".35" />
        </filter>
      </defs>

      {/* [React] map: 0~14 숫자마다 가로줄·세로줄과 네 변의 좌표 글자를 그린다 */}
      {range(size).map((index) => (
        <g key={index}>
          <line
            className={styles.line}
            x1={PADDING}
            y1={toSvg(index)}
            x2={lineEnd}
            y2={toSvg(index)}
          />
          <line
            className={styles.line}
            x1={toSvg(index)}
            y1={PADDING}
            x2={toSvg(index)}
            y2={lineEnd}
          />
          <text className={styles.coord} x={toSvg(index)} y={PADDING - 22}>
            {COLUMN_NAMES[index]}
          </text>
          <text className={styles.coord} x={toSvg(index)} y={lineEnd + 32}>
            {COLUMN_NAMES[index]}
          </text>
          <text className={styles.coord} x={PADDING - 24} y={toSvg(index) + 5}>
            {size - index}
          </text>
          <text className={styles.coord} x={lineEnd + 24} y={toSvg(index) + 5}>
            {size - index}
          </text>
        </g>
      ))}

      {STAR_POINTS.map(({ row, col }) => (
        <circle
          key={`star-${row}-${col}`}
          className={styles.star}
          cx={toSvg(col)}
          cy={toSvg(row)}
          r={4}
        />
      ))}

      {/* 돌: 둔 순서(moves)대로 그리면 수 번호(index + 1)도 같이 안다.
          마지막 수만 떨어지는 움직임(stone 클래스)을 준다 */}
      {game.moves.map(({ row, col }, index) => {
        const stone = game.board[row][col]
        const isLast = index === lastIndex
        return (
          <g key={`${row}-${col}`}>
            <circle
              className={isLast ? styles.stone : undefined}
              cx={toSvg(col)}
              cy={toSvg(row)}
              r={STONE_RADIUS}
              fill={stone === 'BLACK' ? 'url(#omok-black)' : 'url(#omok-white)'}
              filter="url(#omok-shadow)"
            />
            {showsMoveNumbers && (
              <text
                className={`${styles.number} ${isLast ? styles.lastNumber : stone === 'BLACK' ? styles.onBlack : styles.onWhite}`}
                x={toSvg(col)}
                y={toSvg(row) + 5}
              >
                {index + 1}
              </text>
            )}
          </g>
        )
      })}

      {/* 마지막 수 표시: 돌 가운데 작은 점. 수 번호를 볼 때는 빨간 숫자가 대신한다 */}
      {game.lastMove !== null && !showsMoveNumbers && (
        <circle
          className={
            game.board[game.lastMove.row][game.lastMove.col] === 'BLACK'
              ? styles.lastMarkOnBlack
              : styles.lastMarkOnWhite
          }
          cx={toSvg(game.lastMove.col)}
          cy={toSvg(game.lastMove.row)}
          r={5}
        />
      )}

      {/* 이긴 다섯 돌에 빨간 테두리 */}
      {game.winLine.map(({ row, col }) => (
        <circle
          key={`win-${row}-${col}`}
          className={styles.winMark}
          cx={toSvg(col)}
          cy={toSvg(row)}
          r={GAP * 0.47}
        />
      ))}

      {showsHover && (
        <circle
          className={
            game.turn === 'BLACK' ? styles.hoverBlack : styles.hoverWhite
          }
          cx={toSvg(hover.col)}
          cy={toSvg(hover.row)}
          r={STONE_RADIUS}
        />
      )}
    </svg>
  )
}
