import { useRef, useState, type PointerEvent } from 'react'
import { GAMES } from '../domains/game/games'
import { GameScreen } from './GameScreen'
import { IconButton } from './IconButton'
import type { WebPage } from './useEditorTabs'
import styles from './GameWindow.module.css'

// 작은 창 정보 (#143). 무엇을 그릴지(content)만 기억한다.
// 창이 떠 있으면 이 값이 있고, 닫으면 undefined가 된다 (값이 있는 것 자체가 창 모드)
export type GameWindowState = { content: WebPage }

// [React] props: 부모(Workbench)가 넘겨주는 값
type GameWindowProps = {
  gameWindow: GameWindowState
  // × 버튼을 누르면 창 정보를 비운다
  onClose: () => void
}

// 처음 자리(오른쪽 아래)에서 얼마나 옮겼는지(px)
type Offset = {
  x: number
  y: number
}

// 끌기를 시작한 순간의 마우스 위치, 옮긴 거리, 옮길 수 있는 범위
type DragStart = {
  pointerX: number
  pointerY: number
  offset: Offset
  // 창이 화면 밖으로 나가지 않게 x·y가 가질 수 있는 최솟값·최댓값
  minX: number
  maxX: number
  minY: number
  maxY: number
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), max)
}

// 화면 오른쪽 아래에 떠 있는 작은 창 (유튜브 미니 플레이어처럼).
// 탭이 아니라서 탭 줄에 보이지 않고, 다른 탭으로 가도 그대로 떠 있다.
// 제목 줄을 끌어서 옮길 수 있다 (#151). 창을 닫았다 다시 열면 처음 자리로 돌아온다
export function GameWindow({ gameWindow, onClose }: GameWindowProps) {
  const game = GAMES[gameWindow.content]
  // [React] useState: 처음 자리에서 옮긴 거리. 바뀌면 창이 그 자리로 다시 그려진다
  const [offset, setOffset] = useState<Offset>({ x: 0, y: 0 })
  // [React] useRef: 끄는 동안 마우스가 움직일 때마다 쓰는 값이라 화면을 다시 그리지 않는 ref에 둔다.
  // undefined면 지금 끌고 있지 않다는 뜻 (Sash와 같은 방식)
  const dragStartRef = useRef<DragStart>(undefined)

  // 제목 줄을 누르면 → 시작 위치와 옮길 수 있는 범위를 기억하고 → 끌기 시작
  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    // 닫기 버튼을 누른 것이면 끌지 않고 버튼이 그대로 눌리게 둔다
    if (event.target instanceof Element && event.target.closest('button')) {
      return
    }
    // 창 전체의 지금 위치. 화면 네 변까지 남은 거리만큼만 옮길 수 있다
    const windowRect =
      event.currentTarget.parentElement?.getBoundingClientRect()
    if (windowRect === undefined) {
      return
    }
    // 끄는 동안 글자가 파랗게 선택되지 않게 막는다
    event.preventDefault()
    // 마우스가 제목 줄 밖으로 빨리 나가도 계속 움직임을 받게 한다
    event.currentTarget.setPointerCapture(event.pointerId)
    dragStartRef.current = {
      pointerX: event.clientX,
      pointerY: event.clientY,
      offset,
      minX: offset.x - windowRect.left,
      maxX: offset.x + (window.innerWidth - windowRect.right),
      minY: offset.y - windowRect.top,
      maxY: offset.y + (window.innerHeight - windowRect.bottom),
    }
  }

  // 끄는 중이면 → 움직인 거리만큼 옮기되 화면 밖으로는 나가지 않게
  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const dragStart = dragStartRef.current
    if (dragStart === undefined) {
      return
    }
    setOffset({
      x: clamp(
        dragStart.offset.x + event.clientX - dragStart.pointerX,
        dragStart.minX,
        dragStart.maxX,
      ),
      y: clamp(
        dragStart.offset.y + event.clientY - dragStart.pointerY,
        dragStart.minY,
        dragStart.maxY,
      ),
    })
  }

  // 마우스 버튼을 떼면 → 끌기 끝
  const handlePointerUp = () => {
    dragStartRef.current = undefined
  }

  return (
    <div
      // [React] 조건 ? A : B: 대장간은 뽑기부터 로그까지 한 화면에 담으려고 창이 더 높다 (#252)
      className={`${styles.gameWindow} ${gameWindow.content === 'forge' ? styles.tall : ''}`}
      role="dialog"
      aria-label={game.name}
      // [React] style: 옮긴 거리만큼 처음 자리에서 밀어서 그린다
      style={{ transform: `translate(${offset.x}px, ${offset.y}px)` }}
    >
      {/* 제목 줄을 끌면 창이 따라 움직인다 */}
      <div
        className={styles.titleBar}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      >
        <i className={`codicon codicon-${game.icon}`} />
        <span className={styles.title}>{game.name}</span>
        <IconButton icon="close" label="Close Small Window" onClick={onClose} />
      </div>
      <GameScreen page={gameWindow.content} isInWindow />
    </div>
  )
}
