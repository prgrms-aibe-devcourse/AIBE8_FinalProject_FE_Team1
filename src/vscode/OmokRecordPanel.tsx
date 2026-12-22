import type { MyOmokRecord, OmokPlayer } from '../api/game'
import {
  RESULT_LABEL,
  toRecordText,
  toWinRateText,
  UNKNOWN_NICKNAME,
} from '../domains/game/omokRecord'
import {
  TIER_LABEL,
  toNextTier,
  toStreakLevel,
  toStreakMessage,
  toTierProgress,
} from '../domains/game/omokTier'
import { OmokStreakBadge, OmokTierBadge } from './OmokTierBadge'
import styles from './OmokRecordPanel.module.css'

// 연승 칸 수. 커밋 기록 잔디처럼 한 칸이 한 승이고, 이보다 길면 모두 채운다
const STREAK_CELLS = 10

// [React] props: 부모(OmokScreen)가 넘겨주는 값
type OmokRecordPanelProps = {
  // 내 닉네임·전적·최근 대국. 비로그인이거나 받기 전이면 undefined
  myRecord: MyOmokRecord | undefined
}

// 처음 화면(OmokLobby)의 내 전적 카드, "내 전적" 탭 안 (#186). 탭 이름이 제목이라 따로 제목을 두지 않는다.
// 위: 닉네임·티어, 점수와 다음 티어까지, 승·패·무와 승률 (#209) / 가운데: 연승 (#209) / 아래: 최근 5판 (결과 · 상대 · 수)
export function OmokRecordPanel({ myRecord }: OmokRecordPanelProps) {
  // 비로그인이면 서버가 전적을 주지 않는다
  if (myRecord === undefined) {
    return (
      <section>
        <p className={styles.empty}>로그인하면 닉네임과 전적이 보입니다.</p>
      </section>
    )
  }

  const { me, recentGames } = myRecord
  return (
    <>
      <section>
        <div className={styles.profile}>
          <span className={styles.nickname}>
            {me.nickname ?? UNKNOWN_NICKNAME}
          </span>
          <OmokTierBadge tier={me.tier} />
        </div>
        <TierProgress me={me} />
        <div className={styles.stats}>
          <span>{toRecordText(me)}</span>
          <span className={styles.winRate}>승률 {toWinRateText(me)}</span>
        </div>
      </section>
      <StreakSection me={me} />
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

type PlayerProps = {
  me: OmokPlayer
}

// 점수와 다음 티어까지 남은 만큼. 예) "1020점 ▓▓░░░░ Mid까지 180점 (9승)"
function TierProgress({ me }: PlayerProps) {
  const next = toNextTier(me.tier, me.score)
  // [React] style: 막대가 채워진 길이를 점수에 맞춰 바꾼다 (0~100%)
  const width = `${Math.round(toTierProgress(me.tier, me.score) * 100)}%`
  return (
    <div className={styles.tierProgress}>
      <span className={styles.score}>{me.score}점</span>
      <span className={styles.progressBar}>
        <span className={styles.progressFill} style={{ width }} />
      </span>
      <span className={styles.nextTier}>
        {/* [React] 조건 ? A : B: 가장 높은 티어면 남은 점수 대신 최고 티어라고 알린다 */}
        {next === undefined
          ? '최고 티어'
          : `${TIER_LABEL[next.tier]}까지 ${next.remainingScore}점 (${next.remainingWins}승)`}
      </span>
    </div>
  )
}

// 연승 구역. 왼쪽 위: 지금 연승(불꽃) / 오른쪽 위: 최고 연승 / 가운데: 한 승에 한 칸 / 아래: 다음 목표 한 줄.
// 연승 단계(3·5·10)마다 구역 테두리·칸 색이 강해진다 (OmokRecordPanel.module.css의 warm·hot·blaze)
function StreakSection({ me }: PlayerProps) {
  const level = toStreakLevel(me.winStreak)
  // [React] Array.from: 0~9 숫자 배열을 만들어 칸 10개를 그린다. 지금 연승만큼 앞에서부터 채운다
  const cells = Array.from({ length: STREAK_CELLS }, (_, index) => index)
  return (
    <section className={`${styles.streak} ${styles[level]}`}>
      <div className={styles.streakHeader}>
        <span className={styles.streakTitle}>연승</span>
        <OmokStreakBadge winStreak={me.winStreak} />
        <span className={styles.bestStreak}>최고 {me.bestWinStreak}연승</span>
      </div>
      <div className={styles.streakCells} aria-hidden="true">
        {cells.map((index) => (
          <span
            key={index}
            className={`${styles.streakCell} ${index < me.winStreak ? styles.filled : ''}`}
          />
        ))}
      </div>
      <p className={styles.streakMessage}>
        {toStreakMessage(me.winStreak, me.bestWinStreak)}
      </p>
    </section>
  )
}
