import type { OmokTier } from '../../api/game'

// 티어를 낮은 것부터. 다음 티어를 찾을 때 이 순서를 쓴다
const TIERS: OmokTier[] = [
  'INTERN',
  'JUNIOR',
  'MID',
  'SENIOR',
  'STAFF',
  'PRINCIPAL',
]

// 화면에 보일 칭호. 게임처럼 보이지 않게 개발자 직급 이름 그대로 쓴다
export const TIER_LABEL: Record<OmokTier, string> = {
  INTERN: 'Intern',
  JUNIOR: 'Junior',
  MID: 'Mid',
  SENIOR: 'Senior',
  STAFF: 'Staff',
  PRINCIPAL: 'Principal',
}

// 이 점수부터 그 티어다. 서버(BE #303 OmokTier)와 같은 값이다
const TIER_MIN_SCORE: Record<OmokTier, number> = {
  INTERN: 0,
  JUNIOR: 1000,
  MID: 1200,
  SENIOR: 1400,
  STAFF: 1600,
  PRINCIPAL: 1800,
}

// 한 판 이기면 오르는 점수 (서버 OmokStat.WIN_SCORE)
const WIN_SCORE = 20

// 다음 티어와 거기까지 남은 점수·승 수. 이미 가장 높은 티어면 undefined
export function toNextTier(tier: OmokTier, score: number) {
  const next = TIERS[TIERS.indexOf(tier) + 1]
  if (next === undefined) {
    return undefined
  }
  const remainingScore = TIER_MIN_SCORE[next] - score
  return {
    tier: next,
    remainingScore,
    remainingWins: Math.ceil(remainingScore / WIN_SCORE),
  }
}

// 지금 티어 구간에서 얼마나 왔는지 (0~1). 진행 막대에 쓴다. 가장 높은 티어면 1
export function toTierProgress(tier: OmokTier, score: number) {
  const next = TIERS[TIERS.indexOf(tier) + 1]
  if (next === undefined) {
    return 1
  }
  const from = TIER_MIN_SCORE[tier]
  return Math.min(
    1,
    Math.max(0, (score - from) / (TIER_MIN_SCORE[next] - from)),
  )
}

// 연승 단계. 높을수록 표시가 강해진다: 없음(0~2) → 3연승 → 5연승 → 10연승
export type StreakLevel = 'none' | 'warm' | 'hot' | 'blaze'

// 단계가 바뀌는 연승 수. 낮은 것부터
const STREAK_GOALS = [3, 5, 10]

export function toStreakLevel(winStreak: number): StreakLevel {
  if (winStreak >= 10) {
    return 'blaze'
  }
  if (winStreak >= 5) {
    return 'hot'
  }
  if (winStreak >= 3) {
    return 'warm'
  }
  return 'none'
}

// 연승 표시를 남에게도 보여 줄지 (대국자 칸·랭킹). 3연승부터
export function isStreakShown(winStreak: number) {
  return toStreakLevel(winStreak) !== 'none'
}

// 승부욕을 건드리는 한 줄. 다음 단계까지 남은 승 수, 다 넘었으면 최고 기록과 비교한다
export function toStreakMessage(winStreak: number, bestWinStreak: number) {
  if (winStreak === 0) {
    return bestWinStreak === 0
      ? '첫 승을 올리면 연승 기록이 시작됩니다.'
      : `최고 기록은 ${bestWinStreak}연승입니다. 다시 시작해 보세요.`
  }
  const goal = STREAK_GOALS.find((value) => value > winStreak)
  if (goal !== undefined) {
    return `${goal - winStreak}승만 더 하면 ${goal}연승입니다.`
  }
  if (winStreak >= bestWinStreak) {
    return '지금이 최고 기록입니다. 이어 가세요.'
  }
  return `최고 기록 ${bestWinStreak}연승까지 ${bestWinStreak - winStreak}승 남았습니다.`
}
