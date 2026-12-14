import type { KeyboardEvent } from 'react'
import type { OmokGame, Position, Stone } from '../api/game'
import { useOmokGame } from '../domains/game/useOmokGame'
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

// 결과 한 줄. 예) "흑 승리!", "백 기권승", "무승부"
function toResultText(game: OmokGame) {
  const winner = findWinner(game)
  if (winner === undefined) {
    return '무승부'
  }
  return game.resigned
    ? `${STONE_LABEL[winner]} 기권승`
    : `${STONE_LABEL[winner]} 승리!`
}

// 결과 팝업의 설명 한 줄
function toResultDetail(game: OmokGame) {
  const winner = findWinner(game)
  if (winner === undefined) {
    return '판이 가득 찼습니다.'
  }
  if (game.resigned) {
    return `${STONE_LABEL[winner === 'BLACK' ? 'WHITE' : 'BLACK']}이 기권했습니다.`
  }
  return `${game.moves.length}수 만에 다섯 개를 이었습니다.`
}

// 기보에 쓰는 좌표 이름. 예) 가운데 = H8
function toCoordName(size: number, { row, col }: Position) {
  return `${COLUMN_NAMES[col]}${size - row}`
}

// 오목 게임 화면 (#147). 웹 페이지 탭과 작은 창에 들어간다.
// 위쪽: 차례·버튼 / 가운데: 바둑판(+ 결과 팝업) / 오른쪽: 대국자·기보·설정.
// 들어간 칸의 크기에 맞춰 모양이 바뀐다 (#148, OmokScreen.module.css의 @container).
// 탭과 작은 창은 동시에 보이지 않고, 열릴 때마다 기억해 둔 판 번호로 판을 다시 받아서 같은 판이 이어진다
export function OmokScreen() {
  const omok = useOmokGame()
  const { game } = omok

  // 판을 처음 받기 전: 받는 중이거나, 서버에 닿지 못했으면 그 문장
  if (game === undefined) {
    return (
      <div className={styles.loading}>
        {omok.errorMessage === '' ? '판을 불러오는 중...' : omok.errorMessage}
      </div>
    )
  }

  const isPlaying = game.status === 'PLAYING'
  const winner = findWinner(game)
  const blackCount = Math.ceil(game.moves.length / 2)
  const whiteCount = Math.floor(game.moves.length / 2)

  // ⌘/Ctrl + Z: 무르기, Esc: 결과 팝업 닫기.
  // 화면 전체가 아니라 오목 화면 안에서 누를 때만 (다른 탭의 단축키와 겹치지 않게)
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'z') {
      event.preventDefault()
      void omok.undo()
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
            {/* [React] 조건 ? A : B: 두는 중이면 차례, 끝났으면 결과를 보여 준다 */}
            {isPlaying ? (
              <>
                <span className={`${styles.dot} ${styles[game.turn]}`} />
                {STONE_LABEL[game.turn]} 차례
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
              onClick={() => void omok.undo()}
            >
              무르기
            </button>
            <button
              type="button"
              className={`${styles.button} ${omok.isResignArmed ? styles.warn : ''}`}
              disabled={!isPlaying || game.moves.length === 0}
              onClick={() => void omok.resign()}
            >
              {omok.isResignArmed
                ? `${STONE_LABEL[game.turn]} 기권할까요?`
                : '기권'}
            </button>
            <button
              type="button"
              className={`${styles.button} ${styles.primary}`}
              onClick={() => void omok.startNewGame()}
            >
              새 판
            </button>
          </div>
        </header>

        <div className={styles.layout}>
          <div className={styles.boardColumn}>
            <div className={styles.boardWrap}>
              <OmokBoard
                game={game}
                showsMoveNumbers={omok.showsMoveNumbers}
                onPlace={(position) => void omok.placeStone(position)}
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
                        onClick={() => void omok.startNewGame()}
                      >
                        새 판
                      </button>
                      {/* 기권으로 끝난 판은 무를 수 없다 */}
                      {!game.resigned && (
                        <button
                          type="button"
                          className={styles.button}
                          onClick={() => void omok.undo()}
                        >
                          한 수 무르기
                        </button>
                      )}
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
                  className={`${styles.player} ${isPlaying && game.turn === stone ? styles.activePlayer : ''}`}
                >
                  <span className={`${styles.dot} ${styles[stone]}`} />
                  {STONE_LABEL[stone]}
                  <span className={styles.stoneCount}>
                    {stone === 'BLACK' ? blackCount : whiteCount}개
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
                  // [React] map: 둔 순서대로 "1. ● H8". 홀수 번째(index 짝수)가 흑
                  game.moves.map((move, index) => (
                    <span
                      key={`${move.row}-${move.col}`}
                      className={
                        index === game.moves.length - 1
                          ? styles.lastMove
                          : undefined
                      }
                    >
                      {index + 1}. {index % 2 === 0 ? '●' : '○'}{' '}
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
              <kbd>⌘/Ctrl</kbd> + <kbd>Z</kbd> 무르기 · 규칙: 정확히 5개를
              이으면 승리 (6목은 승리 아님)
            </p>
          </aside>
        </div>
      </div>
    </div>
  )
}
