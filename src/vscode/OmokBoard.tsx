import { useState, type MouseEvent } from 'react'
import type { OmokGame, Position } from '../api/game'
import styles from './OmokBoard.module.css'

// SVG 좌표로 칸 간격 40, 가장자리 여백 44 (축 눈금 글자 자리).
// 실제 화면 크기는 viewBox 덕분에 칸에 맞춰 저절로 커지고 줄어든다
const GAP = 40
const PADDING = 44
const STONE_RADIUS = GAP * 0.36
// 축이 격자 끝보다 이만큼 더 나가고, 끝에 화살표를 단다 (그래프 축처럼)
const AXIS_OVERHANG = 22
const ARROW = 6

// [React] props: 부모(OmokScreen)가 넘겨주는 값
type OmokBoardProps = {
  // 서버가 준 판 전체. 이것만 보고 그린다
  game: OmokGame
  // 돌 위에 몇 번째 수인지 보여 줄지 (마지막 수는 강조색 숫자)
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

// 0부터 count-1까지의 숫자 배열. 줄·눈금 글자를 map으로 그릴 때 쓴다
function range(count: number) {
  return Array.from({ length: count }, (_, index) => index)
}

// 한 줄로 놓인 돌들의 양 끝. 서버는 이긴 줄을 순서 없이 주므로(놓은 돌 → 한쪽 → 반대쪽) 위→아래, 왼쪽→오른쪽으로 줄 세워 처음과 끝을 고른다.
// 돌이 없으면 undefined
function findLineEnds(line: Position[]) {
  const sorted = line.toSorted((a, b) => a.row - b.row || a.col - b.col)
  const from = sorted.at(0)
  const to = sorted.at(-1)
  return from === undefined || to === undefined ? undefined : { from, to }
}

// 오목 판 (#147 → #209 그래프 모양). 바둑판처럼 보이지 않게 x·y 그래프처럼 그린다:
// 옅은 격자 → 왼쪽·아래 축과 눈금 숫자(x는 왼쪽부터, y는 아래부터 0) → 돌 → 마지막 수 → 이긴 줄 → 미리 보이는 돌 순서로 겹쳐 그린다.
// 돌은 색이 아니라 테두리로 구분한다: 굵은 실선 원과 얇은 점선 원 (그래프의 점 표시처럼).
// 어두운 테마는 백이, 밝은 테마는 흑이 굵다 (styles/theme.css, #251)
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
  const winEnds = findLineEnds(game.winLine)
  // 미리 보이는 돌은 내 차례이고 빈 칸일 때만 (모양은 지금 차례 = 내 색)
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
      aria-label="좌표 평면"
      onClick={handleClick}
      onMouseMove={(event) => setHover(findPosition(event))}
      onMouseLeave={() => setHover(undefined)}
    >
      {/* [React] map: 0~14 숫자마다 옅은 가로줄·세로줄과 아래(x)·왼쪽(y) 눈금 숫자를 그린다.
          y는 그래프처럼 아래가 0이라 위쪽 줄일수록 숫자가 크다 */}
      {range(size).map((index) => (
        <g key={index}>
          <line
            className={styles.grid}
            x1={PADDING}
            y1={toSvg(index)}
            x2={lineEnd}
            y2={toSvg(index)}
          />
          <line
            className={styles.grid}
            x1={toSvg(index)}
            y1={PADDING}
            x2={toSvg(index)}
            y2={lineEnd}
          />
          <text className={styles.tick} x={toSvg(index)} y={lineEnd + 28}>
            {index}
          </text>
          <text
            className={`${styles.tick} ${styles.yTick}`}
            x={PADDING - 14}
            y={toSvg(index) + 4}
          >
            {size - 1 - index}
          </text>
        </g>
      ))}

      {/* 축: 왼쪽 세로줄(y)과 아래 가로줄(x)을 진하게, 격자 끝보다 조금 더 길게 그리고 끝에 화살표와 이름 */}
      <g className={styles.axis}>
        <line
          x1={PADDING}
          y1={lineEnd}
          x2={lineEnd + AXIS_OVERHANG}
          y2={lineEnd}
        />
        <line
          x1={PADDING}
          y1={lineEnd}
          x2={PADDING}
          y2={PADDING - AXIS_OVERHANG}
        />
        <polyline
          points={`${lineEnd + AXIS_OVERHANG - ARROW},${lineEnd - ARROW} ${lineEnd + AXIS_OVERHANG},${lineEnd} ${lineEnd + AXIS_OVERHANG - ARROW},${lineEnd + ARROW}`}
        />
        <polyline
          points={`${PADDING - ARROW},${PADDING - AXIS_OVERHANG + ARROW} ${PADDING},${PADDING - AXIS_OVERHANG} ${PADDING + ARROW},${PADDING - AXIS_OVERHANG + ARROW}`}
        />
      </g>
      <text
        className={styles.axisName}
        x={lineEnd + AXIS_OVERHANG}
        y={lineEnd + 28}
      >
        x
      </text>
      <text
        className={styles.axisName}
        x={PADDING + 14}
        y={PADDING - AXIS_OVERHANG + 4}
      >
        y
      </text>

      {/* 돌: 둔 순서(moves)대로 그리면 수 번호(index + 1)도 같이 안다.
          속은 판 배경색으로 칠해 뒤의 격자를 가리고, 테두리 모양(굵은 실선 · 얇은 점선)으로 구분한다.
          마지막 수만 떨어지는 움직임(placed 클래스)을 준다 */}
      {game.moves.map(({ row, col }, index) => {
        const stone = game.board[row][col]
        const isLast = index === lastIndex
        return (
          <g key={`${row}-${col}`}>
            <circle
              className={`${stone === 'BLACK' ? styles.black : styles.white} ${isLast ? styles.placed : ''}`}
              cx={toSvg(col)}
              cy={toSvg(row)}
              r={STONE_RADIUS}
            />
            {showsMoveNumbers && (
              <text
                className={`${styles.number} ${isLast ? styles.lastNumber : ''}`}
                x={toSvg(col)}
                y={toSvg(row) + 4}
              >
                {index + 1}
              </text>
            )}
          </g>
        )
      })}

      {/* 마지막 수 표시: 돌 가운데 강조색 점. 수 번호를 볼 때는 강조색 숫자가 대신한다 */}
      {game.lastMove !== null && !showsMoveNumbers && (
        <circle
          className={styles.lastMark}
          cx={toSvg(game.lastMove.col)}
          cy={toSvg(game.lastMove.row)}
          r={4}
        />
      )}

      {/* 이긴 다섯 돌을 빨간 선으로 잇고 테두리를 두른다 (그래프의 추세선처럼) */}
      {winEnds !== undefined && (
        <line
          className={styles.winLine}
          x1={toSvg(winEnds.from.col)}
          y1={toSvg(winEnds.from.row)}
          x2={toSvg(winEnds.to.col)}
          y2={toSvg(winEnds.to.row)}
        />
      )}
      {game.winLine.map(({ row, col }) => (
        <circle
          key={`win-${row}-${col}`}
          className={styles.winMark}
          cx={toSvg(col)}
          cy={toSvg(row)}
          r={STONE_RADIUS + 4}
        />
      ))}

      {showsHover && (
        <circle
          className={`${game.turn === 'BLACK' ? styles.black : styles.white} ${styles.hover}`}
          cx={toSvg(hover.col)}
          cy={toSvg(hover.row)}
          r={STONE_RADIUS}
        />
      )}
    </svg>
  )
}
