import type { ForgeDuelResult } from '../../../api/forge'

// 운이 이만큼(%)보다 좋으면 강타, 이만큼보다 나쁘면 빗맞음 (운의 폭은 서버 규칙 ±10%)
const STRONG_LUCK = 6

// 타격의 세기: strong 강타, normal 보통, weak 빗맞음
export type BlowMood = 'strong' | 'normal' | 'weak'

// 전투의 한 장면 = 한쪽이 한 번 친 것
export type Blow = {
  // 몇 번째 합인지 (1부터)
  round: number
  // 내가 쳤는지. false면 상대가 쳤다
  byMe: boolean
  damage: number
  // 친 쪽의 운. 예) 전투력 100으로 104를 쳤으면 4
  luckPercent: number
  mood: BlowMood
  // 친 쪽이 지금까지 준 타격의 합
  total: number
  // 맞은 뒤 두 사람의 남은 체력 (0~100)
  myHp: number
  opponentHp: number
}

// 서버가 준 타격값(rounds)을 화면이 하나씩 재생할 장면으로 바꾼다 (#246). 승패는 서버가 정한 것을 그대로 쓴다.
// - 체력의 크기는 더 많이 때린 쪽의 타격 합이다. 그래서 진 쪽은 마지막에 정확히 0이 된다
// - 마지막 합은 이긴 쪽이 나중에 친다. 쓰러진 쪽이 또 때리는 장면이 나오지 않게
export function toBlows({ duel, rounds }: ForgeDuelResult): Blow[] {
  const maxHp = Math.max(
    rounds.reduce((sum, { myHit }) => sum + myHit, 0),
    rounds.reduce((sum, { opponentHit }) => sum + opponentHit, 0),
  )
  let myTotal = 0
  let opponentTotal = 0

  return rounds.flatMap(({ myHit, opponentHit }, index) => {
    const strike = (byMe: boolean): Blow => {
      const damage = byMe ? myHit : opponentHit
      const power = byMe ? duel.myWeapon.power : duel.opponentPower
      if (byMe) {
        myTotal += damage
      } else {
        opponentTotal += damage
      }
      const luckPercent = (damage / power - 1) * 100
      return {
        round: index + 1,
        byMe,
        damage,
        luckPercent,
        mood: toMood(luckPercent),
        total: byMe ? myTotal : opponentTotal,
        myHp: toHp(opponentTotal, maxHp),
        opponentHp: toHp(myTotal, maxHp),
      }
    }
    const isLastRound = index === rounds.length - 1
    return isLastRound && duel.result === 'WIN'
      ? [strike(false), strike(true)]
      : [strike(true), strike(false)]
  })
}

function toMood(luckPercent: number): BlowMood {
  if (luckPercent >= STRONG_LUCK) {
    return 'strong'
  }
  return luckPercent <= -STRONG_LUCK ? 'weak' : 'normal'
}

function toHp(damageTaken: number, maxHp: number) {
  return Math.max(0, (1 - damageTaken / maxHp) * 100)
}
