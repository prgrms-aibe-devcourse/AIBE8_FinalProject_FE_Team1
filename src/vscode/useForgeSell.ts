import { useEffect, useState } from 'react'
import type { ForgeRarity, ForgeWeapon } from '../api/forge'
import { formatGold, type ForgeState } from '../domains/game/forge/useForge'

// 팔기 버튼을 한 번 누른 뒤 확인을 기다리는 시간
const SELL_CONFIRM_MS = 2500

// 막 뽑은 +1이어도 바로 팔지 않고 한 번 더 묻는 귀한 희귀도
const PRECIOUS_RARITIES: ForgeRarity[] = ['EPIC', 'LEGENDARY', 'SPECIAL']

// 팔기 전에 한 번 더 눌러 확인받을 무기인지: 한 번이라도 강화했거나 희귀도가 높은 무기
function needsSellConfirm(weapon: ForgeWeapon) {
  return weapon.level > 1 || PRECIOUS_RARITIES.includes(weapon.rarity)
}

// 팔기 버튼의 동작 (#212). 탭의 무기고 표와 작은 창이 같이 쓴다 (#252)
// - sellArmedId: 한 번 눌러 확인을 기다리는 무기 / soldPop: 방금 판 금액 글자
// - disarmSell: 다른 버튼을 눌렀을 때 확인 대기를 푼다
export function useForgeSell(forge: ForgeState) {
  // [React] useState: 팔기를 한 번 누른 무기 id. 같은 무기를 한 번 더 누르면 판다 (실수로 팔지 않게)
  const [sellArmedId, setSellArmedId] = useState<number>()
  // [React] useState: 판 금액이 떠오르는 글자. id가 바뀔 때마다 새로 떠오른다
  const [soldPop, setSoldPop] = useState<{ id: number; text: string }>()

  // [React] useEffect + [sellArmedId]: 팔기를 한 번 누르고 잠시 안 누르면 다시 처음 상태로
  useEffect(() => {
    if (sellArmedId === undefined) {
      return
    }
    const timer = setTimeout(() => setSellArmedId(undefined), SELL_CONFIRM_MS)
    return () => clearTimeout(timer)
  }, [sellArmedId])

  // Delete를 누르면: 막 뽑은 +1 일반·희귀는 바로 팔고(뽑고 파는 일이 잦다), 강화했거나 에픽 이상인 무기는 한 번 더 눌러야 판다
  const sell = async (weapon: ForgeWeapon) => {
    if (needsSellConfirm(weapon) && sellArmedId !== weapon.id) {
      setSellArmedId(weapon.id)
      return
    }
    setSellArmedId(undefined)
    // 서버가 거절하면 undefined. 팔렸을 때만 받은 값을 띄운다
    const price = await forge.sell(weapon)
    if (price !== undefined) {
      setSoldPop({ id: Date.now(), text: `+${formatGold(price)} cr` })
    }
  }

  return {
    sellArmedId,
    soldPop,
    sell,
    disarmSell: () => setSellArmedId(undefined),
  }
}

export type ForgeSell = ReturnType<typeof useForgeSell>
