import type { KeyboardEvent } from 'react'
import type { OmokGame, Position, Stone } from '../api/game'
import { toRecordText, UNKNOWN_NICKNAME } from '../domains/game/omokRecord'
import { isStreakShown } from '../domains/game/omokTier'
import { useOmokBattle } from '../domains/game/useOmokBattle'
import { OmokBoard } from './OmokBoard'
import { OmokLobby } from './OmokLobby'
import { OmokStreakBadge, OmokTierBadge } from './OmokTierBadge'
import styles from './OmokScreen.module.css'

const STONE_LABEL: Record<Stone, string> = { BLACK: '흑', WHITE: '백' }
// 남은 시간이 이 초 이하면 시간 글자를 빨갛게 바꿔 곧 넘어간다고 알린다
const URGENT_SECONDS = 10

// 끝난 판의 이긴 쪽. 무승부나 두는 중이면 undefined
function findWinner(game: OmokGame): Stone | undefined {
  if (game.status === 'BLACK_WIN') {
    return 'BLACK'
  }
  if (game.status === 'WHITE_WIN') {
    return 'WHITE'
  }
  return undefined
}

function toOpposite(stone: Stone): Stone {
  return stone === 'BLACK' ? 'WHITE' : 'BLACK'
}

// 결과 한 줄. 예) "흑 승리!", "백 기권승", "흑 시간승", "백 연결 끊김승", "무승부"
function toResultText(game: OmokGame) {
  const winner = findWinner(game)
  if (winner === undefined) {
    return '무승부'
  }
  if (game.resigned) {
    return `${STONE_LABEL[winner]} 기권승`
  }
  if (game.timedOut) {
    return `${STONE_LABEL[winner]} 시간승`
  }
  if (game.disconnected) {
    return `${STONE_LABEL[winner]} 연결 끊김승`
  }
  return `${STONE_LABEL[winner]} 승리!`
}

// 결과 팝업의 설명 한 줄
function toResultDetail(game: OmokGame) {
  const winner = findWinner(game)
  if (winner === undefined) {
    return '판이 가득 찼습니다.'
  }
  const loser = STONE_LABEL[toOpposite(winner)]
  if (game.resigned) {
    return `${loser}이 기권했습니다.`
  }
  if (game.timedOut) {
    return `${loser}이 3번 연속 시간을 넘겼습니다.`
  }
  if (game.disconnected) {
    return `${loser}이 연결이 끊긴 뒤 3초 안에 돌아오지 않았습니다.`
  }
  return `${game.moves.length}수 만에 다섯 개를 이었습니다.`
}

// 기보에 쓰는 좌표. 판의 축 눈금과 같은 (x, y)로, x는 왼쪽부터 · y는 아래부터 0 (#209). 예) 가운데 = (7, 7)
function toCoordName(size: number, { row, col }: Position) {
  return `(${col}, ${size - 1 - row})`
}

// 그 색 돌의 개수. 대전에서는 시간 초과로 차례만 넘어가기도 해서 "홀수 번째 = 흑"으로 셀 수 없다. 판에서 직접 센다
function countStones(game: OmokGame, stone: Stone) {
  return game.moves.filter(({ row, col }) => game.board[row][col] === stone)
    .length
}

// 오목 대전 화면 (#147 → #172 매칭 대전). 웹 페이지 탭과 작은 창에 들어간다.
// 판이 없으면: 처음 화면(OmokLobby). 판이 있으면 위쪽: 차례·남은 시간·버튼 / 가운데: 바둑판(+ 결과 팝업) / 오른쪽: 대국자·기보·설정.
// 들어간 칸의 크기에 맞춰 모양이 바뀐다 (#148, OmokScreen.module.css의 @container).
// 연결과 판은 omokBattleStore에 있어서 탭과 작은 창을 오가도 같은 판이 이어진다
export function OmokScreen() {
  const omok = useOmokBattle()
  const { game, myStone } = omok

  // 판이 없을 때, 그리고 매칭 직후 잠깐: 처음 화면 (대국 상대 찾기 → 찾는 중 → 찾았습니다, #183)
  if (game === undefined || omok.isMatchFoundShown) {
    return <OmokLobby omok={omok} />
  }

  const winner = findWinner(game)

  // ⌘/Ctrl + Z: 무르기 요청, Esc: 결과 팝업 닫기.
  // 화면 전체가 아니라 오목 화면 안에서 누를 때만 (다른 탭의 단축키와 겹치지 않게)
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'z') {
      event.preventDefault()
      omok.requestUndo()
    }
    if (event.key === 'Escape' && omok.isResultOpen) {
      omok.closeResult()
    }
  }

  return (
    // [React] tabIndex={0}: div도 키보드 입력을 받을 수 있게 한다. 판을 누르면 이 화면에 포커스가 온다
    <div className={styles.omokScreen} tabIndex={0} onKeyDown={handleKeyDown}>
      {/* 바깥 div는 크기 기준(container)이라 자기 자신은 크기에 따라 못 바꾼다. 안쪽 div가 크기에 맞춰 바뀐다 (#148) */}
      <div className={styles.content}>
        <header className={styles.header}>
          <div className={styles.status}>
            {/* [React] 조건 ? A : B: 두는 중이면 누구 차례와 남은 시간, 끝났으면 결과를 보여 준다 */}
            {omok.isPlaying ? (
              <>
                <span className={`${styles.dot} ${styles[game.turn]}`} />
                {omok.isMyTurn ? '내 차례' : '상대 차례'}
                {/* 한 수 남은 시간. 크고 굵게, URGENT_SECONDS 이하로 남으면 빨간색 */}
                <span
                  className={`${styles.timer} ${omok.remainingSeconds <= URGENT_SECONDS ? styles.urgent : ''}`}
                >
                  {omok.remainingSeconds}초
                </span>
                {/* [React] &&: 상대 연결이 끊겼을 때만. 이 시간 안에 돌아오지 않으면 내가 이긴다 */}
                {omok.opponentReconnectSeconds !== undefined && (
                  <span className={styles.count}>
                    상대 연결 끊김 {omok.opponentReconnectSeconds}초
                  </span>
                )}
              </>
            ) : (
              <b>{toResultText(game)}</b>
            )}
            <span className={styles.count}>{game.moves.length}수</span>
            {/* [React] &&: 친구 대국일 때만 */}
            {omok.opponentFriendId !== undefined && (
              <span className={styles.count}>
                친구 대국 · 점수에 반영되지 않음
              </span>
            )}
          </div>
          <div className={styles.actions}>
            <button
              type="button"
              className={styles.button}
              disabled={!omok.canUndo}
              onClick={omok.requestUndo}
            >
              {omok.isUndoRequestedByMe ? '무르기 요청 중' : '무르기'}
            </button>
            <button
              type="button"
              className={`${styles.button} ${omok.isResignArmed ? styles.warn : ''}`}
              disabled={!omok.isPlaying}
              onClick={omok.resign}
            >
              {omok.isResignArmed ? '기권할까요?' : '기권'}
            </button>
            {/* [React] &&: 판이 끝났을 때만 새 대전을 찾거나 AI와 연습하거나, 친구를 초대하는 처음 화면으로 돌아간다.
                [React] <>...</>: 버튼들을 감싸는 빈 태그. 화면에는 아무것도 더하지 않는다 */}
            {!omok.isPlaying && (
              <>
                <button
                  type="button"
                  className={`${styles.button} ${styles.primary}`}
                  onClick={omok.findMatch}
                >
                  새 대전
                </button>
                <button
                  type="button"
                  className={styles.button}
                  onClick={omok.startAiGame}
                >
                  AI 연습
                </button>
                <button
                  type="button"
                  className={styles.button}
                  onClick={omok.leaveGame}
                >
                  처음으로
                </button>
              </>
            )}
          </div>
        </header>

        {/* 상대가 무르기를 요청했을 때만 수락·거절을 보여 준다. 답하지 않고 두면 요청은 없어진다 */}
        {omok.hasUndoRequestFromOpponent && (
          <div className={styles.undoRequest}>
            상대가 무르기를 요청했습니다.
            <button
              type="button"
              className={`${styles.button} ${styles.primary}`}
              onClick={omok.acceptUndo}
            >
              수락
            </button>
            <button
              type="button"
              className={styles.button}
              onClick={omok.rejectUndo}
            >
              거절
            </button>
          </div>
        )}

        <div className={styles.layout}>
          <div className={styles.boardColumn}>
            <div className={styles.boardWrap}>
              <OmokBoard
                game={game}
                showsMoveNumbers={omok.showsMoveNumbers}
                onPlace={omok.placeStone}
                canPlace={omok.isMyTurn}
              />
              {/* [React] &&: 결과 팝업이 열려 있을 때만 판 위에 겹쳐 그린다 */}
              {omok.isResultOpen && (
                <div className={styles.result}>
                  <div className={styles.resultCard} role="dialog">
                    <div className={styles.resultTitle}>
                      {winner !== undefined && (
                        <span
                          className={`${styles.dot} ${styles.bigDot} ${styles[winner]}`}
                        />
                      )}
                      {toResultText(game)}
                    </div>
                    <p className={styles.resultDetail}>
                      {toResultDetail(game)}
                    </p>
                    <div className={styles.resultButtons}>
                      <button
                        type="button"
                        className={`${styles.button} ${styles.primary}`}
                        onClick={omok.findMatch}
                      >
                        새 대전
                      </button>
                      <button
                        type="button"
                        className={styles.button}
                        onClick={omok.startAiGame}
                      >
                        AI 연습
                      </button>
                      <button
                        type="button"
                        className={styles.button}
                        onClick={omok.leaveGame}
                      >
                        처음으로
                      </button>
                      <button
                        type="button"
                        className={styles.button}
                        onClick={omok.closeResult}
                      >
                        판 보기
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
            <p className={styles.errorMessage}>{omok.errorMessage}</p>
          </div>

          <aside className={styles.side}>
            <section>
              <h2 className={styles.sideTitle}>대국자</h2>
              {(['BLACK', 'WHITE'] as const).map((stone) => (
                <div
                  key={stone}
                  className={`${styles.player} ${omok.isPlaying && game.turn === stone ? styles.activePlayer : ''}`}
                >
                  <span className={`${styles.dot} ${styles[stone]}`} />
                  {/* 닉네임·전적·점수·티어·연승은 MATCHED에 온다 (#186, #209). 이 판을 두기 전 기준 */}
                  <div className={styles.playerInfo}>
                    <span className={styles.playerName}>
                      <span className={styles.playerNickname}>
                        {omok.players === undefined
                          ? STONE_LABEL[stone]
                          : (omok.players[stone].nickname ?? UNKNOWN_NICKNAME)}
                        {stone === myStone && ' (나)'}
                      </span>
                      {omok.players !== undefined && (
                        <OmokTierBadge tier={omok.players[stone].tier} />
                      )}
                    </span>
                    {omok.players !== undefined && (
                      <span className={styles.playerRecord}>
                        {omok.players[stone].score}점 ·{' '}
                        {toRecordText(omok.players[stone])}
                        {/* [React] &&: 3연승 이상이면 불꽃. 상대의 연승을 끊고 싶게 만든다 */}
                        {isStreakShown(omok.players[stone].winStreak) && (
                          <OmokStreakBadge
                            winStreak={omok.players[stone].winStreak}
                          />
                        )}
                      </span>
                    )}
                  </div>
                  <span className={styles.stoneCount}>
                    {countStones(game, stone)}개
                  </span>
                </div>
              ))}
            </section>
            <section>
              <h2 className={styles.sideTitle}>기보</h2>
              <div className={styles.moves}>
                {game.moves.length === 0 ? (
                  <span className={styles.emptyMoves}>
                    아직 둔 수가 없습니다.
                  </span>
                ) : (
                  // [React] map: 둔 순서대로 "1. ◌ (7, 7)". 돌 색은 판에서 읽는다 (시간 초과로 차례가 건너뛰어질 수 있다)
                  game.moves.map((move, index) => (
                    <span
                      key={`${move.row}-${move.col}`}
                      className={
                        index === game.moves.length - 1
                          ? styles.lastMove
                          : undefined
                      }
                    >
                      {index + 1}.{' '}
                      <span
                        className={
                          styles[
                            `mark${game.board[move.row][move.col] ?? 'BLACK'}`
                          ]
                        }
                      />{' '}
                      {toCoordName(game.size, move)}
                    </span>
                  ))
                )}
              </div>
            </section>
            <section className={styles.options}>
              <h2 className={styles.sideTitle}>설정</h2>
              <label>
                <input
                  type="checkbox"
                  checked={omok.showsMoveNumbers}
                  onChange={(event) =>
                    omok.setShowsMoveNumbers(event.target.checked)
                  }
                />
                수 번호 보기
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={omok.isSoundOn}
                  onChange={(event) => omok.setIsSoundOn(event.target.checked)}
                />
                소리
              </label>
            </section>
            <p className={styles.shortcut}>
              <kbd>⌘/Ctrl</kbd> + <kbd>Z</kbd> 무르기 요청 · 한 수 30초, 같은
              사람이 3번 연속 넘기면 패배 · 정확히 5개를 이으면 승리
            </p>
          </aside>
        </div>
      </div>
    </div>
  )
}
