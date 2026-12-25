import { useEffect, useState } from 'react'
import { toErrorMessage, toErrorResponse } from '../../../api/client'
import {
  awakenForgeWeapon,
  createForgeAttendance,
  createForgeDuel,
  createForgeFriendDuel,
  createForgeWeapon,
  enhanceForgeWeapon,
  getForgeCatalog,
  getForgeDuels,
  getForgeProfile,
  getForgeWeapons,
  sellForgeWeapon,
  updateForgeRepresentative,
  updateForgeWeaponLock,
  type EnhanceResult,
  type ForgeCatalog,
  type ForgeDuel,
  type ForgeDuelResult,
  type ForgeProfile,
  type ForgeWeapon,
} from '../../../api/forge'
import { useForgeSession } from './forgeSession'

// 처음 받는 상태
// - loading: 받는 중, loaded: 받음, needsLogin: 비로그인(서버가 401), failed: 그 밖의 실패
export type ForgeStatus = 'loading' | 'loaded' | 'needsLogin' | 'failed'

// 버튼을 누른 결과 한 건 (#212). 화면은 이것을 학습 로그처럼 한 줄씩 보여 준다.
// 문장은 화면(vscode/)이 만든다: 같은 결과를 노트북 말투 등 화면마다 다르게 보여 줄 수 있게
export type ForgeLog =
  | { type: 'attend'; reward: number; streak: number }
  | { type: 'forge'; weapon: ForgeWeapon; newDiscovery: boolean }
  | {
      type: 'enhance'
      result: EnhanceResult
      // 강화 전 단계 (하락·성공을 "7 → 8"처럼 보여 줄 때)
      fromLevel: number
      weapon: ForgeWeapon
      tierChanged: boolean
    }
  | { type: 'sell'; weapon: ForgeWeapon; price: number }
  | { type: 'awaken'; from: ForgeWeapon; weapon: ForgeWeapon }
  | { type: 'pin'; weapon: ForgeWeapon }
  // 잠금을 바꿈. weapon.locked가 바뀐 뒤의 값
  | { type: 'lock'; weapon: ForgeWeapon }
  // 일반 무기를 처음 +20으로 만들어 계정 전투력 보너스가 오름. bonusText는 오른 뒤의 보너스 (예: 0.4%)
  | { type: 'mastery'; weapon: ForgeWeapon; bonusText: string }
  | { type: 'duel'; duel: ForgeDuel }
  // 서버가 거절한 요청 (골드 부족 등). message는 서버 문장 그대로
  | { type: 'error'; message: string }

// 로그 한 줄. id는 목록 key와 "방금 쌓인 줄" 표시에 쓴다
export type ForgeLogEntry = ForgeLog & { id: number }

// 화면에 남겨 둘 로그 줄 수
const LOG_LIMIT = 30

// 천년의 대장간 화면의 데이터와 버튼 동작 (#207, #212 결과를 로그로).
// 화면이 열리면 규칙표·내 정보·무기고·최근 결투를 한 번에 받고,
// 버튼(출석·만들기·강화·팔기·각성·대표 무기·결투)을 누르면 서버에 보낸 뒤 받은 값으로 화면을 바꾼다
export function useForge() {
  // [React] useState: 화면에 보일 값. 바뀌면 대장간 화면이 다시 그려진다
  const [status, setStatus] = useState<ForgeStatus>('loading')
  const [errorMessage, setErrorMessage] = useState('')
  const [catalog, setCatalog] = useState<ForgeCatalog>()
  const [profile, setProfile] = useState<ForgeProfile>()
  const [weapons, setWeapons] = useState<ForgeWeapon[]>([])
  const [duels, setDuels] = useState<ForgeDuel[]>([])
  // 무기고에서 고른 무기 id. 큰 그림과 강화 버튼이 이 무기를 가리킨다
  const [selectedId, setSelectedId] = useState<number>()
  // 버튼을 누른 결과. 최근 것이 맨 뒤
  const [logs, setLogs] = useState<ForgeLogEntry[]>([])
  // 서버에 보내는 중이면 true. 버튼을 연달아 눌러 두 번 보내지 않게 막는다
  const [isBusy, setIsBusy] = useState(false)

  // 로그인한 회원이 바뀐 횟수. 바뀌면 아래 useEffect가 처음부터 다시 받는다
  const session = useForgeSession()

  // [React] useEffect + [session]: 화면이 처음 그려진 뒤, 그리고 로그인한 회원이 바뀔 때마다 받는다
  useEffect(() => {
    let isCancelled = false
    const loadAll = async () => {
      setStatus('loading')
      setLogs([])
      try {
        // 내 정보를 먼저 받는다: 처음 온 사람이면 서버가 이때 첫 무기를 만들어 준다
        const myProfile = await getForgeProfile()
        const [rules, myWeapons, myDuels] = await Promise.all([
          getForgeCatalog(),
          getForgeWeapons(),
          getForgeDuels(),
        ])
        if (isCancelled) {
          return
        }
        setProfile(myProfile)
        setCatalog(rules)
        setWeapons(myWeapons)
        setDuels(myDuels)
        setSelectedId(myProfile.representativeWeaponId ?? myWeapons[0]?.id)
        setStatus('loaded')
      } catch (error) {
        if (isCancelled) {
          return
        }
        const isNotLoggedIn =
          toErrorResponse(error)?.code === 'UNAUTHORIZED_EXCEPTION'
        setStatus(isNotLoggedIn ? 'needsLogin' : 'failed')
        setErrorMessage(toErrorMessage(error))
      }
    }
    void loadAll()
    // [React] return 함수: 응답이 오기 전에 화면이 닫히면 받은 값을 버린다
    return () => {
      isCancelled = true
    }
  }, [session])

  const selectedWeapon = weapons.find((weapon) => weapon.id === selectedId)

  // 로그 한 줄을 맨 뒤에 붙인다 (오래된 줄은 LOG_LIMIT를 넘으면 버린다)
  const addLog = (log: ForgeLog) => {
    setLogs((previous) =>
      [...previous, { ...log, id: (previous.at(-1)?.id ?? 0) + 1 }].slice(
        -LOG_LIMIT,
      ),
    )
  }

  // 버튼 하나의 동작을 감싼다: 보내는 동안 버튼을 막고, 서버가 거절하면(골드 부족 등) 서버 문장을 로그에 남긴다.
  // 성공하면 action의 결과를, 막혔거나 실패하면 undefined를 돌려준다 (화면이 결과에 맞춰 연출을 고를 때 쓴다)
  const run = async <T>(action: () => Promise<T>): Promise<T | undefined> => {
    if (isBusy) {
      return undefined
    }
    setIsBusy(true)
    try {
      return await action()
    } catch (error) {
      addLog({ type: 'error', message: toErrorMessage(error) })
      return undefined
    } finally {
      setIsBusy(false)
    }
  }

  // 골드만 새 값으로 (내 정보의 다른 칸은 그대로)
  const updateGold = (gold: number) => {
    setProfile((previous) => previous && { ...previous, gold })
  }

  // 무기고에서 같은 id의 무기를 새 값으로 바꾼다. 부서진 무기(DESTROYED)는 무기고에서 뺀다
  const replaceWeapon = (weapon: ForgeWeapon) => {
    setWeapons((previous) =>
      weapon.status === 'ACTIVE'
        ? previous.map((item) => (item.id === weapon.id ? weapon : item))
        : previous.filter((item) => item.id !== weapon.id),
    )
  }

  // 대표 무기가 바뀌면 무기고의 representative 표시도 같이 바꾼다
  const markRepresentative = (weaponId: number) => {
    setWeapons((previous) =>
      previous.map((item) => ({
        ...item,
        representative: item.id === weaponId,
      })),
    )
    setProfile(
      (previous) =>
        previous && { ...previous, representativeWeaponId: weaponId },
    )
  }

  // 내 정보와 무기고를 서버에서 다시 받는다.
  // 무기를 팔거나 부수면 대표 무기·계정 보너스가 서버 규칙대로 바뀌는데,
  // 그 규칙을 화면에서 또 계산하면 서버와 어긋날 수 있어서 바뀐 값을 그대로 받아 쓴다
  const reload = async () => {
    const [myProfile, myWeapons] = await Promise.all([
      getForgeProfile(),
      getForgeWeapons(),
    ])
    setProfile(myProfile)
    setWeapons(myWeapons)
    // 고르고 있던 무기가 남아 있으면 그대로 두고, 사라졌으면 대표 무기를 고른다
    setSelectedId((previous) =>
      myWeapons.some((weapon) => weapon.id === previous)
        ? previous
        : (myProfile.representativeWeaponId ?? myWeapons[0]?.id),
    )
    return myProfile
  }

  // 출석: 골드를 받고 오늘 출석 표시
  const attend = () =>
    run(async () => {
      const attendance = await createForgeAttendance()
      setProfile(
        (previous) =>
          previous && {
            ...previous,
            gold: attendance.gold,
            attendedToday: true,
            attendanceStreak: attendance.attendanceStreak,
          },
      )
      addLog({
        type: 'attend',
        reward: attendance.reward,
        streak: attendance.attendanceStreak,
      })
    })

  // 무기 만들기: 무기고 맨 뒤에 붙이고 새 무기를 고른다
  const forge = () =>
    run(async () => {
      const result = await createForgeWeapon()
      setWeapons((previous) => [...previous, result.weapon])
      setSelectedId(result.weapon.id)
      updateGold(result.gold)
      addLog({
        type: 'forge',
        weapon: result.weapon,
        newDiscovery: result.newDiscovery,
      })
    })

  // 고른 무기 강화: 결과(성공·도약·유지·하락·파괴)를 로그에 남기고 돌려준다 (화면이 결과에 맞는 연출을 고른다)
  const enhance = (weapon: ForgeWeapon) =>
    run(async () => {
      const result = await enhanceForgeWeapon(weapon.id)
      replaceWeapon(result.weapon)
      updateGold(result.gold)
      addLog({
        type: 'enhance',
        result: result.result,
        fromLevel: weapon.level,
        weapon: result.weapon,
        tierChanged: result.tierChanged,
      })
      // 부서지면 대표 무기가 바뀔 수 있고, +20이 되면(nextCost가 null) 계정 보너스가 오를 수 있다
      if (result.result === 'DESTROY' || result.weapon.nextCost === null) {
        const myProfile = await reload()
        if (
          catalog !== undefined &&
          profile !== undefined &&
          myProfile.powerBonus > profile.powerBonus
        ) {
          addLog({
            type: 'mastery',
            weapon: result.weapon,
            bonusText: formatPowerBonus(myProfile.powerBonus, catalog),
          })
        }
      }
      return result.result
    })

  // 무기 팔기: 대표 무기도 팔 수 있다. 판 값을 돌려준다 (화면이 표 아래에 띄운다)
  const sell = (weapon: ForgeWeapon) =>
    run(async () => {
      const result = await sellForgeWeapon(weapon.id)
      addLog({ type: 'sell', weapon, price: result.price })
      await reload()
      return result.price
    })

  // +20 무기 각성: 원래 무기는 추억의 서고로 가고 새 무기가 무기고에 들어온다
  const awaken = (weapon: ForgeWeapon) =>
    run(async () => {
      const result = await awakenForgeWeapon(weapon.id)
      setWeapons((previous) => [
        ...previous.filter((item) => item.id !== weapon.id),
        result.weapon,
      ])
      setSelectedId(result.weapon.id)
      if (weapon.representative) {
        markRepresentative(result.weapon.id)
      }
      updateGold(result.gold)
      addLog({ type: 'awaken', from: weapon, weapon: result.weapon })
    })

  const changeRepresentative = (weapon: ForgeWeapon) =>
    run(async () => {
      await updateForgeRepresentative(weapon.id)
      markRepresentative(weapon.id)
      addLog({ type: 'pin', weapon })
    })

  // 무기를 잠그거나 푼다. 잠근 무기는 팔 수 없다
  const toggleLock = (weapon: ForgeWeapon) =>
    run(async () => {
      const changed = { ...weapon, locked: !weapon.locked }
      await updateForgeWeaponLock(weapon.id, changed.locked)
      replaceWeapon(changed)
      addLog({ type: 'lock', weapon: changed })
    })

  // 결투: friendId가 있으면 그 친구와, 없으면 AI와 겨룬다.
  // playBattle은 화면이 전투를 재생하는 함수다. 다 보여 줄 때까지 기다린 뒤 골드·전적·기록을 바꾼다.
  // 기다리는 동안은 isBusy라 강화·팔기 버튼도 막힌다 (전투 중에 골드가 바뀌면 여기서 옛 골드로 덮어쓰게 된다)
  const duel = (
    playBattle: (result: ForgeDuelResult) => Promise<void>,
    friendId?: number,
  ) =>
    run(async () => {
      const result =
        friendId === undefined
          ? await createForgeDuel()
          : await createForgeFriendDuel(friendId)
      await playBattle(result)
      setDuels((previous) => [result.duel, ...previous])
      setProfile(
        (previous) =>
          previous && {
            ...previous,
            gold: result.gold,
            remainingDuels: result.remainingDuels,
            duelWins:
              previous.duelWins + (result.duel.result === 'WIN' ? 1 : 0),
            duelDraws:
              previous.duelDraws + (result.duel.result === 'DRAW' ? 1 : 0),
            duelLosses:
              previous.duelLosses + (result.duel.result === 'LOSE' ? 1 : 0),
          },
      )
      addLog({ type: 'duel', duel: result.duel })
      return result.duel
    })

  return {
    status,
    errorMessage,
    catalog,
    profile,
    weapons,
    duels,
    selectedWeapon,
    logs,
    isBusy,
    select: setSelectedId,
    attend,
    forge,
    enhance,
    sell,
    awaken,
    changeRepresentative,
    toggleLock,
    duel,
  }
}

export type ForgeState = ReturnType<typeof useForge>

// 숫자를 세 자리마다 쉼표로. 예) 200000 → "200,000"
export function formatGold(gold: number) {
  return gold.toLocaleString('ko-KR')
}

// 계정 전투력 보너스를 퍼센트 글자로. 예) 4 (천분율) → "0.4%"
export function formatPowerBonus(bonus: number, catalog: ForgeCatalog) {
  return `${Number(((bonus * 100) / catalog.powerBonusTotal).toFixed(1))}%`
}
