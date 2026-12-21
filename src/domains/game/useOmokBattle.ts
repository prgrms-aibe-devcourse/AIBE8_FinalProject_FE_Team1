import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { OmokGame, Position } from '../../api/game'
import { isBoolean, useStoredState } from '../../shared/useStoredState'
import {
  acceptOmokUndo,
  cancelOmokMatch,
  findOmokMatch,
  getOmokBattleState,
  placeOmokStone,
  rejectOmokUndo,
  requestOmokUndo,
  resignOmokGame,
  subscribeOmokBattle,
} from './omokBattleStore'
import { playStoneSound, playWinSound } from './omokSound'

// 남은 시간을 다시 계산하는 간격. 1초보다 짧게 해야 숫자가 1초씩 고르게 줄어든다
const COUNTDOWN_TICK_MS = 250

// 남은 초. 마감이 없거나 지났으면 0
function toRemainingSeconds(deadline: string | null, now: number) {
  if (deadline === null) {
    return 0
  }
  return Math.max(0, Math.ceil((Date.parse(deadline) - now) / 1000))
}

// 내가 무르기를 요청할 수 있는지 (서버 규칙과 같다, BE #257):
// 두는 중이고, 지금 상대 차례이고, 마지막 돌이 내 것이고, 아직 요청하지 않았고, 이 수로 거절당하지 않았을 때
function canRequestUndo(game: OmokGame, myStone: string | undefined) {
  if (game.status !== 'PLAYING' || game.lastMove === null) {
    return false
  }
  const { row, col } = game.lastMove
  return (
    game.turn !== myStone &&
    game.board[row][col] === myStone &&
    game.undoRequestedBy === null &&
    !game.undoRejected
  )
}

// 오목 대전 화면에 필요한 값과 동작 (#172).
// 연결·판·내 색은 omokBattleStore가 들고 있고(탭↔작은 창을 오가도 유지), 여기서는 화면에만 필요한 것을 더한다:
// 결과 팝업, 소리, 기권 두 번 누르기, 남은 시간, 설정
export function useOmokBattle() {
  // [React] useSyncExternalStore: React 바깥(omokBattleStore)의 값을 구독한다. 값이 바뀌면 화면을 다시 그린다
  const battle = useSyncExternalStore(subscribeOmokBattle, getOmokBattleState)
  const { game, myStone } = battle
  // 승패 팝업을 띄울지. [판 보기]를 누르면 닫고 끝난 판을 그대로 본다
  const [isResultOpen, setIsResultOpen] = useState(false)
  // 기권 버튼을 한 번 눌렀는지. 실수로 누르지 않게 두 번 눌러야 기권한다
  const [isResignArmed, setIsResignArmed] = useState(false)
  // [React] useState: 지금 시각. 두는 중에는 짧은 간격으로 바꿔 남은 시간을 다시 그린다
  const [now, setNow] = useState(() => Date.now())
  // 설정: 돌 위에 수 번호 보기, 효과음. 새로고침해도 유지
  const [showsMoveNumbers, setShowsMoveNumbers] = useStoredState(
    'omok.showMoveNumbers',
    false,
    isBoolean,
  )
  const [isSoundOn, setIsSoundOn] = useStoredState(
    'omok.sound',
    true,
    isBoolean,
  )
  // [React] useRef: 바로 전에 그린 판. 판이 바뀐 것이 "돌이 놓인 것"인지, "끝난 것"인지 비교하는 데만 쓴다
  const previousGameRef = useRef(game)

  const isPlaying = game?.status === 'PLAYING'

  // [React] useEffect + [game]: 판이 바뀔 때마다 실행된다.
  // 내 수든 상대 수든 서버가 보낸 판으로 알게 되므로 소리·결과 팝업도 여기서 정한다
  useEffect(() => {
    const previous = previousGameRef.current
    previousGameRef.current = game
    if (game === undefined || previous?.id !== game.id) {
      setIsResultOpen(false)
      return
    }
    if (isSoundOn && game.moves.length > previous.moves.length) {
      playStoneSound()
    }
    if (previous.status === 'PLAYING' && game.status !== 'PLAYING') {
      setIsResultOpen(true)
      setIsResignArmed(false)
      if (isSoundOn && !game.resigned) {
        playWinSound()
      }
    }
  }, [game, isSoundOn])

  // [React] useEffect + [isPlaying]: 두는 중에만 시계를 돌린다. 화면이 사라지거나 판이 끝나면 멈춘다(clearInterval).
  // 기다리는 동안 멈춰 있던 시각으로 남은 시간을 크게 그리지 않게, 판이 시작되면 바로 한 번 시각을 새로 잡는다
  useEffect(() => {
    if (!isPlaying) {
      return
    }
    const tick = () => setNow(Date.now())
    tick()
    const timer = setInterval(tick, COUNTDOWN_TICK_MS)
    return () => clearInterval(timer)
  }, [isPlaying])

  // 교차점을 누르면 내 차례일 때만 내 색으로 둔다 (색은 서버가 정한다)
  const isMyTurn = game?.status === 'PLAYING' && game.turn === myStone
  const placeStone = (position: Position) => {
    if (isMyTurn) {
      setIsResignArmed(false)
      placeOmokStone(position)
    }
  }

  // 첫 번째 누름은 "기권할까요?"로 바꾸기만 하고, 두 번째 누름에 내가 기권한다
  const resign = () => {
    if (!isResignArmed) {
      setIsResignArmed(true)
      return
    }
    setIsResignArmed(false)
    resignOmokGame()
  }

  const canUndo = game !== undefined && canRequestUndo(game, myStone)

  return {
    ...battle,
    isPlaying,
    isMyTurn,
    remainingSeconds:
      game === undefined ? 0 : toRemainingSeconds(game.deadline, now),
    // 상대가 나에게 무르기를 요청했는지. 수락·거절 버튼을 띄운다
    hasUndoRequestFromOpponent:
      game?.status === 'PLAYING' &&
      game.undoRequestedBy !== null &&
      game.undoRequestedBy !== myStone,
    isUndoRequestedByMe:
      game?.status === 'PLAYING' && game.undoRequestedBy === myStone,
    canUndo,
    isResultOpen,
    closeResult: () => setIsResultOpen(false),
    isResignArmed,
    findMatch: findOmokMatch,
    cancelMatch: cancelOmokMatch,
    placeStone,
    requestUndo: () => {
      if (canUndo) {
        requestOmokUndo()
      }
    },
    acceptUndo: acceptOmokUndo,
    rejectUndo: rejectOmokUndo,
    resign,
    // 새로고침으로 판을 잃었는데 서버에 대국이 남아 있을 때, 그 대국을 기권으로 끝낸다
    resignLostGame: resignOmokGame,
    showsMoveNumbers,
    setShowsMoveNumbers,
    isSoundOn,
    setIsSoundOn,
  }
}
