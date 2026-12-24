import { apiClient } from './client'

// 천년의 대장간 서버 요청 (#207). 모두 로그인해야 한다 (비로그인이면 401).
// 규칙과 숫자의 기준은 백엔드 docs/forge/README.md. 화면은 숫자를 직접 적지 않고 catalog로 받아 쓴다

// 무기 종류 (검·도끼·지팡이·활·단검)
export type ForgeWeaponType = 'SWORD' | 'AXE' | 'STAFF' | 'BOW' | 'DAGGER'

// 희귀도. 낮은 것부터
export type ForgeRarity = 'COMMON' | 'RARE' | 'EPIC' | 'LEGENDARY' | 'SPECIAL'

// 무기 상태: 무기고에 있음 / 강화하다 부서짐 / 각성해서 새 무기로 바뀜 (뒤의 둘은 추억의 서고에 남는다)
export type ForgeWeaponStatus = 'ACTIVE' | 'DESTROYED' | 'AWAKENED'

// 강화 결과: 한 단계 오름 / 두 단계 오름(도약) / 그대로 / 한 단계 내려감 / 부서짐
export type EnhanceResult = 'SUCCESS' | 'JUMP' | 'KEEP' | 'DOWN' | 'DESTROY'

export type DuelResult = 'WIN' | 'DRAW' | 'LOSE'

// 다음 강화의 결과별 확률. 천분율이라 합이 catalog.chanceTotal(1000)이다
export type ForgeChances = {
  success: number
  keep: number
  down: number
  destroy: number
  // 한 번에 두 단계 오르는 도약
  jump: number
}

// 무기 한 자루 (백엔드 ForgeWeaponResponse)
export type ForgeWeapon = {
  id: number
  // 무기 종류 code (roster.ts의 code와 같다)
  kind: string
  type: ForgeWeaponType
  rarity: ForgeRarity
  // 지금 단계의 이름 (5단계마다 바뀐다)
  name: string
  level: number
  // 모습 번호 0~4 (+1~5, +6~10, +11~15, +16~19, +20)
  tier: number
  // 무기의 전투력. 계정 보너스(ForgeProfile.powerBonus)는 빠져 있다
  power: number
  // 지금까지 오른 가장 높은 단계
  bestLevel: number
  status: ForgeWeaponStatus
  // 다음 강화 비용과 확률. +20이거나 무기고에 없으면 null
  nextCost: number | null
  nextChances: ForgeChances | null
  // 지금 팔면 받는 골드
  sellPrice: number
  // +20이라 각성할 수 있는지
  awakenable: boolean
  // 대표 무기인지 (결투·랭킹에 나간다)
  representative: boolean
  // 잠갔는지. 잠근 무기는 서버가 팔기를 거절한다
  locked: boolean
}

// 내 대장간 정보 (백엔드 ForgeProfileResponse). 처음 오면 서버가 첫 무기를 준다
export type ForgeProfile = {
  // 탈퇴했거나 닉네임이 없으면 null
  nickname: string | null
  gold: number
  attendedToday: boolean
  attendanceStreak: number
  representativeWeaponId: number | null
  duelWins: number
  duelDraws: number
  duelLosses: number
  // 오늘 더 신청할 수 있는 결투 수
  remainingDuels: number
  // 계정 전투력 보너스. catalog.powerBonusTotal이 100%다 (천분율이면 4 = 0.4%)
  powerBonus: number
}

// 규칙표 (백엔드 ForgeCatalogResponse). 화면에 쓰는 칸만 적었다
export type ForgeCatalog = {
  rarities: { code: ForgeRarity; label: string }[]
  // 무기 만들기 비용
  forgeCost: number
  attendanceGold: number
  // 무기고에 둘 수 있는 무기 수
  weaponLimit: number
  // 계정 전투력 보너스를 나누는 수 (천분율이면 1000)
  powerBonusTotal: number
  // 일반 무기를 종류마다 처음 +20으로 만들 때 오르는 보너스
  powerBonusPerMastery: number
  // 확률을 나누는 수 (천분율이면 1000)
  chanceTotal: number
}

export type ForgeAttendance = {
  // 이번에 받은 골드 (7일째면 보너스 포함)
  reward: number
  attendanceStreak: number
  // 받은 뒤 가진 골드
  gold: number
}

// 무기를 만들거나 각성한 결과. newDiscovery는 도감에 처음 남았는지
export type ForgeWeaponResult = {
  weapon: ForgeWeapon
  gold: number
  newDiscovery: boolean
}

// 강화 결과. 부서졌으면 weapon.status가 DESTROYED. tierChanged는 모습이 바뀌는 단계에 올랐는지
export type ForgeEnhance = {
  result: EnhanceResult
  weapon: ForgeWeapon
  gold: number
  tierChanged: boolean
  newDiscovery: boolean
}

export type ForgeSell = {
  price: number
  gold: number
}

// 결투 때의 무기 (그 뒤 강화되거나 부서져도 결투 때 값 그대로)
export type ForgeDuelWeapon = {
  kind: string
  rarity: ForgeRarity
  name: string
  level: number
  power: number
}

// 결투 한 판 (백엔드 ForgeDuelResponse)
export type ForgeDuel = {
  id: number
  result: DuelResult
  myScore: number
  opponentScore: number
  myWeapon: ForgeDuelWeapon
  // AI(서버 이름은 더미)와 겨뤘는지. AI는 내 대표 무기와 같은 무기로 싸워서 opponentWeapon이 null이다
  dummy: boolean
  // 친구가 나에게 걸어서 내가 방어한 판인지
  defended: boolean
  // 상대가 탈퇴했으면 null
  opponentNickname: string | null
  opponentWeapon: ForgeDuelWeapon | null
  opponentPower: number
  rewardGold: number
  // 결투 시각 (한국 시간, 예: 2026-12-22T18:30:00)
  duelAt: string
}

// 한 합(서로 한 번씩 치기)의 타격값 (백엔드 DuelRound)
export type ForgeDuelRound = {
  myHit: number
  opponentHit: number
}

// 결투 직후에만 받는 결과. rounds는 치고받은 순서대로이고, 저장되지 않아 지난 기록에는 없다
export type ForgeDuelResult = {
  duel: ForgeDuel
  rounds: ForgeDuelRound[]
  gold: number
  remainingDuels: number
}

// 무기 랭킹 한 줄. 한 사람당 대표 무기 하나
export type ForgeRanker = {
  rank: number
  nickname: string
  kind: string
  rarity: ForgeRarity
  name: string
  level: number
  power: number
}

export type ForgeRanking = {
  rankers: ForgeRanker[]
  hasNext: boolean
}

// 도감. discovered는 모은 칸, total은 전체 칸 수 (무기 종류 수 × 모습 수)
export type ForgeCollection = {
  discovered: { kind: string; tier: number }[]
  total: number
}

// GET /api/forge/catalog
export async function getForgeCatalog(): Promise<ForgeCatalog> {
  const response = await apiClient.get<ForgeCatalog>('/api/forge/catalog')
  return response.data
}

// GET /api/forge/me
export async function getForgeProfile(): Promise<ForgeProfile> {
  const response = await apiClient.get<ForgeProfile>('/api/forge/me')
  return response.data
}

// POST /api/forge/attendance. 오늘 이미 받았으면 409 FORGE_ALREADY_ATTENDED_EXCEPTION
export async function createForgeAttendance(): Promise<ForgeAttendance> {
  const response = await apiClient.post<ForgeAttendance>(
    '/api/forge/attendance',
  )
  return response.data
}

// GET /api/forge/weapons: 무기고
export async function getForgeWeapons(): Promise<ForgeWeapon[]> {
  const response = await apiClient.get<ForgeWeapon[]>('/api/forge/weapons')
  return response.data
}

// GET /api/forge/memories: 추억의 서고 (부서지거나 각성한 무기)
export async function getForgeMemories(): Promise<ForgeWeapon[]> {
  const response = await apiClient.get<ForgeWeapon[]>('/api/forge/memories')
  return response.data
}

// POST /api/forge/weapons: 무기 만들기 (골드 부족 409 FORGE_NOT_ENOUGH_GOLD_EXCEPTION, 무기고 가득 409 FORGE_WEAPON_LIMIT_EXCEPTION)
export async function createForgeWeapon(): Promise<ForgeWeaponResult> {
  const response = await apiClient.post<ForgeWeaponResult>('/api/forge/weapons')
  return response.data
}

// POST /api/forge/weapons/{weaponId}/enhance
export async function enhanceForgeWeapon(
  weaponId: number,
): Promise<ForgeEnhance> {
  const response = await apiClient.post<ForgeEnhance>(
    `/api/forge/weapons/${weaponId}/enhance`,
  )
  return response.data
}

// POST /api/forge/weapons/{weaponId}/awaken: +20 무기를 같은 종류의 더 높은 희귀도로
export async function awakenForgeWeapon(
  weaponId: number,
): Promise<ForgeWeaponResult> {
  const response = await apiClient.post<ForgeWeaponResult>(
    `/api/forge/weapons/${weaponId}/awaken`,
  )
  return response.data
}

// POST /api/forge/weapons/{weaponId}/sell
export async function sellForgeWeapon(weaponId: number): Promise<ForgeSell> {
  const response = await apiClient.post<ForgeSell>(
    `/api/forge/weapons/${weaponId}/sell`,
  )
  return response.data
}

// PUT(잠그기)·DELETE(풀기) /api/forge/weapons/{weaponId}/lock (204). 잠근 무기를 팔면 409 FORGE_WEAPON_LOCKED_EXCEPTION
export async function updateForgeWeaponLock(
  weaponId: number,
  locked: boolean,
): Promise<void> {
  const url = `/api/forge/weapons/${weaponId}/lock`
  await (locked ? apiClient.put(url) : apiClient.delete(url))
}

// PUT /api/forge/weapons/{weaponId}/representative (204)
export async function updateForgeRepresentative(
  weaponId: number,
): Promise<void> {
  await apiClient.put(`/api/forge/weapons/${weaponId}/representative`)
}

// POST /api/forge/duels: AI(더미)와 결투 (하루 횟수를 넘으면 409 FORGE_DUEL_LIMIT_EXCEPTION)
export async function createForgeDuel(): Promise<ForgeDuelResult> {
  const response = await apiClient.post<ForgeDuelResult>('/api/forge/duels')
  return response.data
}

// POST /api/forge/duels/friends/{memberId}: 친구와 결투. 상대가 접속해 있지 않아도 바로 결과가 나온다.
// 친구가 아니면 403, 친구에게 대표 무기가 없으면 409. 하루 횟수는 AI 결투와 합쳐서 센다
export async function createForgeFriendDuel(
  memberId: number,
): Promise<ForgeDuelResult> {
  const response = await apiClient.post<ForgeDuelResult>(
    `/api/forge/duels/friends/${memberId}`,
  )
  return response.data
}

// GET /api/forge/duels: 최근 결투 20판 (내가 방어한 판도 내 입장으로 온다)
export async function getForgeDuels(): Promise<ForgeDuel[]> {
  const response = await apiClient.get<ForgeDuel[]>('/api/forge/duels')
  return response.data
}

// GET /api/forge/ranking. nickname을 주면 그 글자가 들어간 회원만 (순위는 전체 순위 그대로). page는 0부터
export async function getForgeRanking(
  nickname: string,
  page: number,
): Promise<ForgeRanking> {
  const response = await apiClient.get<ForgeRanking>('/api/forge/ranking', {
    params: { nickname: nickname === '' ? undefined : nickname, page },
  })
  return response.data
}

// GET /api/forge/collection
export async function getForgeCollection(): Promise<ForgeCollection> {
  const response = await apiClient.get<ForgeCollection>('/api/forge/collection')
  return response.data
}
