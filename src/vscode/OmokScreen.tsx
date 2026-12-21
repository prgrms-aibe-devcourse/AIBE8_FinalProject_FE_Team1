import type { KeyboardEvent } from 'react'
import type { OmokGame, Position, Stone } from '../api/game'
import { LOBBY_GAME } from '../domains/game/omokBattleStore'
import { useOmokBattle } from '../domains/game/useOmokBattle'
import { OmokBoard } from './OmokBoard'
import styles from './OmokScreen.module.css'

const STONE_LABEL: Record<Stone, string> = { BLACK: '흑', WHITE: '백' }
const COLUMN_NAMES = 'ABCDEFGHIJKLMNO'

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

// 결과 한 줄. 예) "흑 승리!", "백 기권승", "흑 시간승", "무승부"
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
  return `${game.moves.length}수 만에 다섯 개를 이었습니다.`
}

// 기보에 쓰는 좌표 이름. 예) 가운데 = H8
function toCoordName(size: number, { row, col }: Position) {
  return `${COLUMN_NAMES[col]}${size - row}`
}

// 그 색 돌의 개수. 대전에서는 시간 초과로 차례만 넘어가기도 해서 "홀수 번째 = 흑"으로 셀 수 없다. 판에서 직접 센다
function countStones(game: OmokGame, stone: Stone) {
  return game.moves.filter(({ row, col }) => game.board[row][col] === stone)
    .length
}

// 오목 대전 화면 (#147 → #172 매칭 대전). 웹 페이지 탭과 작은 창에 들어간다.
// 판이 없으면: 빈 판 위 카드에 대전 찾기 / 매칭 중 + 취소. 판이 있으면 위쪽: 차례·남은 시간·버튼 / 가운데: 바둑판(+ 결과 팝업) / 오른쪽: 대국자·기보·설정.
// 들어간 칸의 크기에 맞춰 모양이 바뀐다 (#148, OmokScreen.module.css의 @container).
// 연결과 판은 omokBattleStore에 있어서 탭과 작은 창을 오가도 같은 판이 이어진다
export function OmokScreen() {
  const omok = useOmokBattle()
  const { game, myStone } = omok

  // 판이 없을 때: 빈 판 위 카드에 [대전 찾기], 누르면 "매칭 중..." + [취소] (#183)
  if (game === undefined) {
    return (
      <div className={styles.omokScreen}>
        <div className={styles.content}>
          <div className={styles.layout}>
            <div className={styles.boardColumn}>
              <div className={styles.boardWrap}>
                {/* 카드 뒤에 깔리는 빈 판. 둘 수 없다 (canPlace={false}) */}
                <OmokBoard
                  game={LOBBY_GAME}
                  showsMoveNumbers={false}
                  onPlace={() => {}}
                  canPlace={false}
                />
                <div className={styles.result}>
                  <div className={styles.resultCard}>
                    {/* [React] 조건 ? A : B: 기다리는 중이면 "매칭 중..." + [취소], 아니면 [대전 찾기] */}
                    {omok.phase === 'waiting' ? (
                      <>
                        {/* 점 세 개가 하나씩 나타나기를 되풀이한다: 매칭 중. → 매칭 중.. → 매칭 중... (CSS 애니메이션) */}
                        <div className={styles.resultTitle} role="status">
                          매칭 중
                          <span className={styles.matchingDots}>
                            <span>.</span>
                            <span>.</span>
                            <span>.</span>
                          </span>
                        </div>
                        <p className={styles.resultDetail}>
                          상대가 들어오면 바로 시작합니다.
                        </p>
                        <div className={styles.resultButtons}>
                          <button
                            type="button"
                            className={styles.button}
                            onClick={omok.cancelMatch}
                          >
                            취소
                          </button>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className={styles.resultTitle}>오목 대전</div>
                        <p className={styles.resultDetail}>
                          로그인한 사람끼리 실시간으로 둡니다. 먼저 들어온
                          사람이 흑입니다.
                        </p>
                        <div className={styles.resultButtons}>
                          <button
                            type="button"
                            className={`${styles.button} ${styles.primary}`}
                            onClick={omok.findMatch}
                          >
                            대전 찾기
                          </button>
                          {/* 새로고침해서 판을 잃었는데 서버에 대국이 남아 있으면, 기권으로 끝내고 새로 찾을 수 있게 한다 */}
                          {omok.isStuckInOtherGame && (
                            <button
                              type="button"
                              className={`${styles.button} ${styles.warn}`}
                              onClick={omok.resignLostGame}
                            >
                              진행 중인 대국 기권하기
                            </button>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>
              <p className={styles.errorMessage}>{omok.errorMessage}</p>
            </div>
          </div>
        </div>
      </div>
    )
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
                <span className={styles.count}>{omok.remainingSeconds}초</span>
              </>
            ) : (
              <b>{toResultText(game)}</b>
            )}
            <span className={styles.count}>{game.moves.length}수</span>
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
            {/* [React] &&: 판이 끝났을 때만 새 대전을 찾을 수 있다 */}
            {!omok.isPlaying && (
              <button
                type="button"
                className={`${styles.button} ${styles.primary}`}
                onClick={omok.findMatch}
              >
                새 대전
              </button>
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
                  {STONE_LABEL[stone]}
                  {stone === myStone && ' (나)'}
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
                  // [React] map: 둔 순서대로 "1. ● H8". 돌 색은 판에서 읽는다 (시간 초과로 차례가 건너뛰어질 수 있다)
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
                      {game.board[move.row][move.col] === 'BLACK' ? '●' : '○'}{' '}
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
