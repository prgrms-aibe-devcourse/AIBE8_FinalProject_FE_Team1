import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { OmokGame, Position, Stone } from '../../api/game'
import { isBoolean, useStoredState } from '../../shared/useStoredState'
import {
  acceptOmokUndo,
  cancelOmokInvite,
  cancelOmokMatch,
  findOmokMatch,
  getOmokBattleState,
  inviteOmokFriend,
  leaveOmokGame,
  type OmokBattleState,
  loadMyOmokRecord,
  placeOmokStone,
  rejectOmokUndo,
  requestOmokUndo,
  resignOmokGame,
  startOmokAiGame,
  subscribeOmokBattle,
} from './omokBattleStore'
import { playStoneSound, playWinSound } from './omokSound'

// 남은 시간을 다시 계산하는 간격. 1초보다 짧게 해야 숫자가 1초씩 고르게 줄어든다
const COUNTDOWN_TICK_MS = 250
// 매칭되면 판으로 넘어가기 전에 "상대를 찾았습니다"를 보여 주는 시간
const MATCH_FOUND_SHOWN_MS = 1500

// 남은 초. 마감이 없거나 지났으면 0
export function toRemainingSeconds(deadline: string | null, now: number) {
  if (deadline === null) {
    return 0
  }
  return Math.max(0, Math.ceil((Date.parse(deadline) - now) / 1000))
}

// 기다린 초. [대전 찾기]를 누른 시각부터 매칭된 시각(아직이면 지금)까지
function toWaitingSeconds(
  { waitingStartedAt, matchedAt }: OmokBattleState,
  now: number,
) {
  if (waitingStartedAt === undefined) {
    return 0
  }
  return Math.max(0, Math.floor(((matchedAt ?? now) - waitingStartedAt) / 1000))
}

// 상대가 다시 접속해야 하는 남은 초. 상대 연결이 끊기지 않았거나 판이 없으면 undefined (BE #178)
function toOpponentReconnectSeconds(
  game: OmokGame | undefined,
  myStone: Stone | undefined,
  now: number,
) {
  if (game === undefined || myStone === undefined) {
    return undefined
  }
  const deadline =
    game.reconnectDeadlines[myStone === 'BLACK' ? 'WHITE' : 'BLACK']
  return deadline === undefined ? undefined : toRemainingSeconds(deadline, now)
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
  const { game, myStone, matchedAt, memberGeneration, sentInvite } = battle
  // 승패 팝업을 띄울지. [판 보기]를 누르면 닫고 끝난 판을 그대로 본다
  const [isResultOpen, setIsResultOpen] = useState(false)
  // 매칭 직후 "상대를 찾았습니다"를 보여 주는 중인지. 잠깐 뒤 판으로 넘어간다
  const [isMatchFoundShown, setIsMatchFoundShown] = useState(false)
  // 기권 버튼을 한 번 눌렀는지. 실수로 누르지 않게 두 번 눌러야 기권한다
  const [isResignArmed, setIsResignArmed] = useState(false)
  // [React] useState: 지금 시각. 두는 중에는 짧은 간격으로 바꿔 남은 시간을 다시 그린다
  const [now, setNow] = useState(() => Date.now())
  // 설정: 돌 위에 수 번호 보기, 효과음. 둘 다 처음에는 꺼져 있고, 바꾸면 새로고침해도 유지
  const [showsMoveNumbers, setShowsMoveNumbers] = useStoredState(
    'omok.showMoveNumbers',
    false,
    isBoolean,
  )
  const [isSoundOn, setIsSoundOn] = useStoredState(
    'omok.soundOn',
    false,
    isBoolean,
  )
  // [React] useRef: 바로 전에 그린 판. 판이 바뀐 것이 "돌이 놓인 것"인지, "끝난 것"인지 비교하는 데만 쓴다
  const previousGameRef = useRef(game)

  const isPlaying = game?.status === 'PLAYING'

  // [React] useEffect + [memberGeneration]: 오목 화면이 처음 그려질 때와 로그인한 회원이 바뀔 때 내 전적을 받는다
  useEffect(() => {
    void loadMyOmokRecord()
  }, [memberGeneration])

  // [React] useEffect + [game]: 판이 바뀔 때마다 실행된다.
  // 내 수든 상대 수든 서버가 보낸 판으로 알게 되므로 소리·결과 팝업도 여기서 정한다
  useEffect(() => {
    const previous = previousGameRef.current
    previousGameRef.current = game
    if (game === undefined || previous?.id !== game.id) {
      setIsResultOpen(false)
      // 판이 없다가(대전 찾는 중) 새 판이 생겼으면 방금 매칭된 것이다.
      // 다시 접속해 이어받은 판(RESUMED)과 AI 대전은 매칭 시각이 없어서 "상대를 찾았습니다"를 띄우지 않는다
      if (
        previous === undefined &&
        game !== undefined &&
        matchedAt !== undefined
      ) {
        setIsMatchFoundShown(true)
      }
      return
    }
    if (isSoundOn && game.moves.length > previous.moves.length) {
      playStoneSound()
    }
    if (previous.status === 'PLAYING' && game.status !== 'PLAYING') {
      // 끝난 판이 서버 전적에 들어갔으니 다시 받는다
      void loadMyOmokRecord()
      setIsResultOpen(true)
      setIsResignArmed(false)
      if (isSoundOn && !game.resigned) {
        playWinSound()
      }
    }
  }, [game, isSoundOn, matchedAt])

  // [React] useEffect + [isMatchFoundShown]: "상대를 찾았습니다"를 띄웠으면 잠깐 뒤 내린다(판이 보인다).
  // 그 전에 화면이 사라지면 타이머를 지운다(clearTimeout)
  useEffect(() => {
    if (!isMatchFoundShown) {
      return
    }
    const timer = setTimeout(
      () => setIsMatchFoundShown(false),
      MATCH_FOUND_SHOWN_MS,
    )
    return () => clearTimeout(timer)
  }, [isMatchFoundShown])

  // 두는 중에는 남은 시간을, 기다리는 중에는 기다린 시간을, 초대한 뒤에는 초대가 사라질 때까지 남은 시간을 센다
  const isClockRunning =
    isPlaying || battle.phase === 'waiting' || sentInvite !== undefined

  // [React] useEffect + [isClockRunning]: 두는 중·기다리는 중에만 시계를 돌린다. 화면이 사라지거나 멈출 때 clearInterval.
  // 멈춰 있던 시각으로 시간을 크게 그리지 않게, 시계가 시작되면 바로 한 번 시각을 새로 잡는다
  useEffect(() => {
    if (!isClockRunning) {
      return
    }
    const tick = () => setNow(Date.now())
    tick()
    const timer = setInterval(tick, COUNTDOWN_TICK_MS)
    return () => clearInterval(timer)
  }, [isClockRunning])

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
    // 상대 연결이 끊겼으면 이 초 안에 돌아오지 않을 때 내가 이긴다. 끊기지 않았으면 undefined
    opponentReconnectSeconds: isPlaying
      ? toOpponentReconnectSeconds(game, myStone, now)
      : undefined,
    // 상대를 기다린 초. 매칭되면 매칭된 시각에서 멈춘다
    waitingSeconds: toWaitingSeconds(battle, now),
    // 보낸 초대에 친구가 답할 수 있는 남은 초. 아직 전해지지 않았으면 undefined
    inviteRemainingSeconds:
      sentInvite && toRemainingSeconds(sentInvite.expiresAt, now),
    isMatchFoundShown,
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
    startAiGame: startOmokAiGame,
    cancelMatch: cancelOmokMatch,
    inviteFriend: inviteOmokFriend,
    cancelInvite: cancelOmokInvite,
    leaveGame: leaveOmokGame,
    placeStone,
    requestUndo: () => {
      if (canUndo) {
        requestOmokUndo()
      }
    },
    acceptUndo: acceptOmokUndo,
    rejectUndo: rejectOmokUndo,
    resign,
    showsMoveNumbers,
    setShowsMoveNumbers,
    isSoundOn,
    setIsSoundOn,
  }
}

// 오목 화면 부품들이 props로 받는 useOmokBattle의 값
export type OmokBattle = ReturnType<typeof useOmokBattle>
