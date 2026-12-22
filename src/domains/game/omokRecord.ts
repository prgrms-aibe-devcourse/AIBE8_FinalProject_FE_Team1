import type { OmokPlayer, OmokResult } from '../../api/game'

// 탈퇴한 회원은 서버가 닉네임을 주지 않는다 (null)
export const UNKNOWN_NICKNAME = '알 수 없음'

export const RESULT_LABEL: Record<OmokResult, string> = {
  WIN: '승',
  LOSS: '패',
  DRAW: '무',
}

// 전적 한 줄. 예) "3승 1패", 무승부가 있으면 "3승 1패 1무"
export function toRecordText({ wins, losses, draws }: OmokPlayer) {
  const text = `${wins}승 ${losses}패`
  return draws > 0 ? `${text} ${draws}무` : text
}

// 승률. 예) "75%". 둔 판이 없으면 "-"
export function toWinRateText({ wins, losses, draws }: OmokPlayer) {
  const total = wins + losses + draws
  return total === 0 ? '-' : `${Math.round((wins / total) * 100)}%`
}
