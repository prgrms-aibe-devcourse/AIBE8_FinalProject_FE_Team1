import { useEffect, useRef, useState } from 'react'
import { toErrorMessage } from '../../api/client'
import {
  createOmokGame,
  getOmokGame,
  placeOmokStone,
  resignOmokGame,
  undoOmokMove,
  type OmokGame,
  type Position,
} from '../../api/game'
import {
  isBoolean,
  isString,
  useStoredState,
} from '../../vscode/useStoredState'
import { playStoneSound, playWinSound } from './omokSound'

// 오목 한 판을 서버와 주고받는다 (#147).
// 흐름: 판 받기 → 화면이 그림 → 돌 두기·무르기·기권 요청 → 서버가 준 판 전체로 바꾸기 → 화면이 다시 그림.
// 규칙·승패 판정은 서버(OmokGame·OmokBoard)가 한다. 여기서는 받은 판을 들고 있기만 한다.
// 지금은 한 화면에서 둘이 번갈아 두어서 "지금 차례 색"으로 둔다. 실시간 대전에서는 서버가 정한 내 색으로 둔다
export function useOmokGame() {
  // [React] useState: 서버가 준 판 전체. 처음 받기 전에는 undefined (화면은 "불러오는 중")
  const [game, setGame] = useState<OmokGame>()
  // 판 아래에 빨간 글씨로 보여 줄 서버 에러 문장 (예: "이미 돌이 있는 자리입니다.")
  const [errorMessage, setErrorMessage] = useState('')
  // 승패 팝업을 띄울지. [판 보기]를 누르면 닫고 끝난 판을 그대로 본다
  const [isResultOpen, setIsResultOpen] = useState(false)
  // 기권 버튼을 한 번 눌렀는지. 실수로 누르지 않게 두 번 눌러야 기권한다
  const [isResignArmed, setIsResignArmed] = useState(false)
  // 새로고침해도 같은 판을 이어 보도록 판 번호를 브라우저에 기억한다
  const [savedGameId, setSavedGameId] = useStoredState(
    'omok.gameId',
    '',
    isString,
  )
  // [React] useRef: 화면이 처음 열릴 때 기억해 둔 판 번호. 처음 한 번만 읽으면 돼서 ref에 둔다
  const firstGameIdRef = useRef(savedGameId)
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
  // [React] useRef: 요청을 보내는 중인지. 화면에 보일 값이 아니라서 state 대신 ref에 둔다.
  // 빠르게 두 번 눌러도 요청을 한 번만 보낸다
  const isRequestingRef = useRef(false)

  // [React] useEffect + []: 화면이 처음 그려진 뒤 한 번만 실행된다.
  // 기억해 둔 판이 있으면 다시 받고, 없거나 서버에서 사라졌으면(서버를 다시 켬) 새 판을 만든다
  useEffect(() => {
    // 받아 오기 전에 화면이 사라졌으면 결과를 버린다
    let isCancelled = false

    const loadGame = async () => {
      try {
        const firstGameId = firstGameIdRef.current
        const loadedGame =
          firstGameId === ''
            ? await createOmokGame()
            : await getOmokGame(firstGameId).catch(() => createOmokGame())
        if (!isCancelled) {
          setGame(loadedGame)
        }
      } catch (error) {
        if (!isCancelled) {
          setErrorMessage(toErrorMessage(error))
        }
      }
    }

    void loadGame()
    return () => {
      isCancelled = true
    }
  }, [])

  // [React] useEffect + [game]: 판이 바뀔 때마다(새 판 포함) 판 번호를 브라우저에 기억한다
  useEffect(() => {
    if (game !== undefined) {
      setSavedGameId(game.id)
    }
  }, [game, setSavedGameId])

  // 요청 공통 처리: 겹친 요청 막기 → 보내기 → 받은 판으로 바꾸기. 실패하면 서버 문장을 보여 준다.
  // 성공하면 받은 판을, 실패하면 undefined를 돌려준다
  const request = async (send: () => Promise<OmokGame>) => {
    if (isRequestingRef.current) {
      return undefined
    }
    isRequestingRef.current = true
    setIsResignArmed(false)
    try {
      const nextGame = await send()
      setGame(nextGame)
      setErrorMessage('')
      setIsResultOpen(false)
      return nextGame
    } catch (error) {
      setErrorMessage(toErrorMessage(error))
      return undefined
    } finally {
      isRequestingRef.current = false
    }
  }

  const startNewGame = () => request(createOmokGame)

  // 교차점을 누르면 지금 차례 색으로 둔다. 이 수로 판이 끝나면 팝업과 승리 소리
  const placeStone = async (position: Position) => {
    if (game === undefined || game.status !== 'PLAYING') {
      return
    }
    const nextGame = await request(() =>
      placeOmokStone(game.id, game.turn, position),
    )
    if (nextGame === undefined) {
      return
    }
    if (isSoundOn) {
      playStoneSound()
    }
    if (nextGame.status !== 'PLAYING') {
      setIsResultOpen(true)
      if (isSoundOn) {
        playWinSound()
      }
    }
  }

  // 둔 수가 있고 기권으로 끝나지 않았을 때만 무를 수 있다 (서버 규칙과 같다)
  const canUndo = game !== undefined && game.moves.length > 0 && !game.resigned

  const undo = async () => {
    if (game === undefined || !canUndo) {
      return
    }
    await request(() => undoOmokMove(game.id))
  }

  // 첫 번째 누름은 "기권할까요?"로 바꾸기만 하고, 두 번째 누름에 지금 차례인 쪽이 기권한다
  const resign = async () => {
    if (game === undefined) {
      return
    }
    if (!isResignArmed) {
      setIsResignArmed(true)
      return
    }
    const nextGame = await request(() => resignOmokGame(game.id, game.turn))
    if (nextGame !== undefined) {
      setIsResultOpen(true)
    }
  }

  return {
    game,
    errorMessage,
    isResultOpen,
    closeResult: () => setIsResultOpen(false),
    isResignArmed,
    canUndo,
    startNewGame,
    placeStone,
    undo,
    resign,
    showsMoveNumbers,
    setShowsMoveNumbers,
    isSoundOn,
    setIsSoundOn,
  }
}
