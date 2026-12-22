import type { OmokPlayer, OmokResult } from '../../api/game'

// 탈퇴한 회원은 서버가 닉네임을 주지 않는다 (null)
export const UNKNOWN_NICKNAME = '알 수 없음'

export const RESULT_LABEL: Record<OmokResult, string> = {
  WIN: '승',
  LOSS: '패',
  DRAW: '무',
}

// 승·패·무만 있으면 된다. 대국자(OmokPlayer)와 랭킹 한 줄(OmokRanker)이 같이 쓴다
type WinLossDraw = Pick<OmokPlayer, 'wins' | 'losses' | 'draws'>

// 전적 한 줄. 예) "3승 1패", 무승부가 있으면 "3승 1패 1무"
export function toRecordText({ wins, losses, draws }: WinLossDraw) {
  const text = `${wins}승 ${losses}패`
  return draws > 0 ? `${text} ${draws}무` : text
}

// 승률. 예) "75%". 둔 판이 없으면 "-"
export function toWinRateText({ wins, losses, draws }: WinLossDraw) {
  const total = wins + losses + draws
  return total === 0 ? '-' : `${Math.round((wins / total) * 100)}%`
}
