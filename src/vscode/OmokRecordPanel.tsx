import type { MyOmokRecord } from '../api/game'
import {
  RESULT_LABEL,
  toRecordText,
  toWinRateText,
  UNKNOWN_NICKNAME,
} from '../domains/game/omokRecord'
import styles from './OmokRecordPanel.module.css'

// [React] props: 부모(OmokScreen)가 넘겨주는 값
type OmokRecordPanelProps = {
  // 내 닉네임·전적·최근 대국. 비로그인이거나 받기 전이면 undefined
  myRecord: MyOmokRecord | undefined
}

// 처음 화면(OmokLobby)의 내 전적 카드 안 (#186).
// 위: 닉네임과 승·패·무, 승률 / 아래: 최근 5판 (결과 · 상대 · 수)
export function OmokRecordPanel({ myRecord }: OmokRecordPanelProps) {
  // 비로그인이면 서버가 전적을 주지 않는다
  if (myRecord === undefined) {
    return (
      <section>
        <h2 className={styles.title}>내 전적</h2>
        <p className={styles.empty}>로그인하면 닉네임과 전적이 보입니다.</p>
      </section>
    )
  }

  const { me, recentGames } = myRecord
  return (
    <>
      <section>
        <h2 className={styles.title}>내 전적</h2>
        <div className={styles.nickname}>{me.nickname ?? UNKNOWN_NICKNAME}</div>
        <div className={styles.stats}>
          <span>{toRecordText(me)}</span>
          <span className={styles.winRate}>승률 {toWinRateText(me)}</span>
        </div>
      </section>
      <section className={styles.recent}>
        <h2 className={styles.title}>최근 대국</h2>
        {/* [React] 조건 ? A : B: 둔 판이 없으면 안내, 있으면 최근 것부터 한 줄씩 */}
        {recentGames.length === 0 ? (
          <p className={styles.empty}>아직 둔 대국이 없습니다.</p>
        ) : (
          <ul className={styles.recentGames}>
            {/* [React] map: 판마다 "승  상대닉네임  23수". key는 판 번호 */}
            {recentGames.map((recentGame) => (
              <li key={recentGame.gameId} className={styles.recentGame}>
                <span
                  className={`${styles.result} ${styles[recentGame.result]}`}
                >
                  {RESULT_LABEL[recentGame.result]}
                </span>
                <span className={styles.opponent}>
                  {recentGame.opponentNickname ?? UNKNOWN_NICKNAME}
                </span>
                <span className={styles.moveCount}>
                  {recentGame.moveCount}수
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  )
}
