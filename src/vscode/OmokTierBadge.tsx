import type { OmokTier } from '../api/game'
import { TIER_LABEL, toStreakLevel } from '../domains/game/omokTier'
import styles from './OmokTierBadge.module.css'

// [React] props: 부모(전적 카드·랭킹·대국자 칸)가 넘겨주는 값
type OmokTierBadgeProps = {
  tier: OmokTier
}

// 티어 칭호 한 칸 (#209). 예) [Junior]. VSCode 확장 목록의 작은 표시처럼 보이게, 티어마다 테두리·글자 색이 다르다
export function OmokTierBadge({ tier }: OmokTierBadgeProps) {
  return (
    <span className={`${styles.tier} ${styles[tier]}`}>{TIER_LABEL[tier]}</span>
  )
}

type OmokStreakBadgeProps = {
  winStreak: number
}

// 연승 표시 (#209). VSCode 불꽃 아이콘 + 연승 수. 예) 5연승이면 불꽃 5. 연승 단계(3·5·10)가 오를수록 색이 진해지고,
// 10연승부터는 천천히 깜빡여 눈에 띈다. 몇 연승부터 보일지는 부모가 정한다
export function OmokStreakBadge({ winStreak }: OmokStreakBadgeProps) {
  return (
    <span
      className={`${styles.streak} ${styles[toStreakLevel(winStreak)]}`}
      title={`${winStreak}연승 중`}
    >
      <i className="codicon codicon-flame" />
      {winStreak}
    </span>
  )
}
