import { useEffect, useState } from 'react'
import { toErrorMessage, toErrorResponse } from '../../../api/client'
import {
  awakenForgeWeapon,
  createForgeAttendance,
  createForgeDuel,
  createForgeWeapon,
  enhanceForgeWeapon,
  getForgeCatalog,
  getForgeDuels,
  getForgeProfile,
  getForgeWeapons,
  sellForgeWeapon,
  updateForgeRepresentative,
  type EnhanceResult,
  type ForgeCatalog,
  type ForgeDuel,
  type ForgeProfile,
  type ForgeWeapon,
} from '../../../api/forge'
import { useForgeSession } from './forgeSession'

// 처음 받는 상태
// - loading: 받는 중, loaded: 받음, needsLogin: 비로그인(서버가 401), failed: 그 밖의 실패
export type ForgeStatus = 'loading' | 'loaded' | 'needsLogin' | 'failed'

// 버튼을 누른 뒤 화면 위쪽에 한 줄로 보여 줄 알림. tone으로 색을 나눈다
export type ForgeNotice = {
  text: string
  tone: 'good' | 'bad' | 'info'
}

const ENHANCE_NOTICE: Record<EnhanceResult, ForgeNotice> = {
  SUCCESS: { text: '강화 성공!', tone: 'good' },
  KEEP: { text: '강화 실패. 단계는 그대로입니다.', tone: 'info' },
  DOWN: { text: '강화 실패. 한 단계 내려갔습니다.', tone: 'bad' },
  DESTROY: {
    text: '무기가 부서졌습니다. 추억의 서고에 남습니다.',
    tone: 'bad',
  },
}

// 천년의 대장간 화면의 데이터와 버튼 동작 (#207).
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
  const [notice, setNotice] = useState<ForgeNotice>()
  // 서버에 보내는 중이면 true. 버튼을 연달아 눌러 두 번 보내지 않게 막는다
  const [isBusy, setIsBusy] = useState(false)

  // 로그인한 회원이 바뀐 횟수. 바뀌면 아래 useEffect가 처음부터 다시 받는다
  const session = useForgeSession()

  // [React] useEffect + [session]: 화면이 처음 그려진 뒤, 그리고 로그인한 회원이 바뀔 때마다 받는다
  useEffect(() => {
    let isCancelled = false
    const loadAll = async () => {
      setStatus('loading')
      setNotice(undefined)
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

  // 버튼 하나의 동작을 감싼다: 보내는 동안 버튼을 막고, 서버가 거절하면(골드 부족 등) 서버 문장을 알림에 띄운다
  const run = async (action: () => Promise<void>) => {
    if (isBusy) {
      return
    }
    setIsBusy(true)
    try {
      await action()
    } catch (error) {
      setNotice({ text: toErrorMessage(error), tone: 'bad' })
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
      setNotice({
        text: `출석 보상 ${formatGold(attendance.reward)}G를 받았습니다. (${attendance.attendanceStreak}일 연속)`,
        tone: 'good',
      })
    })

  // 무기 만들기: 무기고 맨 뒤에 붙이고 새 무기를 고른다
  const forge = () =>
    run(async () => {
      const result = await createForgeWeapon()
      setWeapons((previous) => [...previous, result.weapon])
      setSelectedId(result.weapon.id)
      updateGold(result.gold)
      setNotice({
        text: `${result.weapon.name}을(를) 만들었습니다.${result.newDiscovery ? ' 도감에 새로 남았습니다.' : ''}`,
        tone: 'good',
      })
    })

  // 고른 무기 강화: 결과(성공·유지·하락·파괴)를 알림에 띄운다
  const enhance = (weaponId: number) =>
    run(async () => {
      const result = await enhanceForgeWeapon(weaponId)
      replaceWeapon(result.weapon)
      updateGold(result.gold)
      const base = ENHANCE_NOTICE[result.result]
      const extra = result.tierChanged
        ? ` 모습이 바뀌었습니다: ${result.weapon.name}`
        : ''
      setNotice({ ...base, text: base.text + extra })
    })

  // 고른 무기 팔기: 무기고에서 빼고 남은 첫 무기를 고른다
  const sell = (weaponId: number) =>
    run(async () => {
      const result = await sellForgeWeapon(weaponId)
      const rest = weapons.filter((weapon) => weapon.id !== weaponId)
      setWeapons(rest)
      setSelectedId(rest[0]?.id)
      updateGold(result.gold)
      setNotice({
        text: `${formatGold(result.price)}G에 팔았습니다.`,
        tone: 'info',
      })
    })

  // +20 무기 각성: 원래 무기는 추억의 서고로 가고 새 무기가 무기고에 들어온다
  const awaken = (weaponId: number) =>
    run(async () => {
      const result = await awakenForgeWeapon(weaponId)
      const wasRepresentative = profile?.representativeWeaponId === weaponId
      setWeapons((previous) => [
        ...previous.filter((weapon) => weapon.id !== weaponId),
        result.weapon,
      ])
      setSelectedId(result.weapon.id)
      if (wasRepresentative) {
        markRepresentative(result.weapon.id)
      }
      updateGold(result.gold)
      setNotice({
        text: `각성했습니다: ${result.weapon.name}`,
        tone: 'good',
      })
    })

  const changeRepresentative = (weaponId: number) =>
    run(async () => {
      await updateForgeRepresentative(weaponId)
      markRepresentative(weaponId)
      setNotice({ text: '대표 무기를 바꿨습니다.', tone: 'info' })
    })

  // 더미와 결투: 결과를 최근 결투 맨 앞에 붙인다
  const duel = () =>
    run(async () => {
      const result = await createForgeDuel()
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
      setNotice(toDuelNotice(result.duel))
    })

  return {
    status,
    errorMessage,
    catalog,
    profile,
    weapons,
    duels,
    selectedWeapon,
    notice,
    isBusy,
    select: setSelectedId,
    attend,
    forge,
    enhance,
    sell,
    awaken,
    changeRepresentative,
    duel,
  }
}

export type ForgeState = ReturnType<typeof useForge>

function toDuelNotice(duel: ForgeDuel): ForgeNotice {
  const reward = `보상 ${formatGold(duel.rewardGold)}G`
  if (duel.result === 'WIN') {
    return { text: `결투 승리! ${reward}`, tone: 'good' }
  }
  if (duel.result === 'DRAW') {
    return { text: `무승부. ${reward}`, tone: 'info' }
  }
  return { text: `결투 패배. ${reward}`, tone: 'bad' }
}

// 골드를 세 자리마다 쉼표로. 예) 200000 → "200,000"
export function formatGold(gold: number) {
  return gold.toLocaleString('ko-KR')
}
