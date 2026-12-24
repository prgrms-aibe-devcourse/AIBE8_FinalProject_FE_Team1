import type {
  DuelResult,
  EnhanceResult,
  ForgeDuel,
  ForgeWeapon,
} from '../api/forge'
import { formatGold, type ForgeLog } from '../domains/game/forge/useForge'

// 천년의 대장간을 학습 노트북처럼 보이게 하는 말 (#212).
// 무기 = 체크포인트, 단계 = epoch, 전투력 = score, 골드 = cr(GPU 크레딧), 희귀도 = channel

// 무기의 체크포인트 이름. 예) DWARF → dwarf
export function toCheckpointName(weapon: Pick<ForgeWeapon, 'kind'>) {
  return weapon.kind.toLowerCase()
}

// 로그 한 줄의 색: good 초록, warn 노랑, bad 빨강, epic 보라, gold 금색, info 회색
export type LogTone = 'good' | 'warn' | 'bad' | 'epic' | 'gold' | 'info'

export type LogLine = {
  text: string
  // 같은 줄 끝의 한국어 주석 (# 강화 성공)
  note: string
  tone: LogTone
}

const ENHANCE_LINE: Record<
  EnhanceResult,
  (log: Extract<ForgeLog, { type: 'enhance' }>) => LogLine
> = {
  SUCCESS: ({ weapon, tierChanged }) => ({
    text: `✓ success · epoch ${weapon.level - 1} → ${weapon.level} · score ${weapon.power}${tierChanged ? ' · new sample' : ''}`,
    note: tierChanged ? `강화 성공, 모습이 바뀜: ${weapon.name}` : '강화 성공',
    tone: 'good',
  }),
  JUMP: ({ fromLevel, weapon, tierChanged }) => ({
    text: `⇈ jump · epoch ${fromLevel} → ${weapon.level} · score ${weapon.power}${tierChanged ? ' · new sample' : ''}`,
    note: tierChanged
      ? `도약! 두 단계 성공, 모습이 바뀜: ${weapon.name}`
      : '도약! 한 번에 두 단계 성공',
    tone: 'gold',
  }),
  KEEP: ({ weapon }) => ({
    text: `● no change · epoch ${weapon.level}`,
    note: '강화 실패 (단계 유지)',
    tone: 'info',
  }),
  DOWN: ({ fromLevel, weapon }) => ({
    text: `↓ down · epoch ${fromLevel} → ${weapon.level}`,
    note: '강화 실패 (한 단계 하락)',
    tone: 'warn',
  }),
  DESTROY: ({ weapon }) => ({
    text: `✗ crashed · ${toCheckpointName(weapon)} checkpoint lost`,
    note: '무기 파괴 (추억의 서고로)',
    tone: 'bad',
  }),
}

const DUEL_WORD: Record<DuelResult, string> = {
  WIN: 'better',
  DRAW: 'tie',
  LOSE: 'worse',
}

const DUEL_TONE: Record<DuelResult, LogTone> = {
  WIN: 'good',
  DRAW: 'info',
  LOSE: 'bad',
}

// 결투 상대의 이름. 탈퇴한 친구는 닉네임이 없다
export function toOpponentName(
  duel: Pick<ForgeDuel, 'dummy' | 'opponentNickname'>,
) {
  return duel.dummy ? 'AI' : (duel.opponentNickname ?? '탈퇴한 회원')
}

// 결투 결과를 평가 결과 말로. 예) better (148.20 vs 141.03)
export function toEvaluateWord(result: DuelResult) {
  return DUEL_WORD[result]
}

export function toEvaluateTone(result: DuelResult) {
  return DUEL_TONE[result]
}

// 로그 한 건을 학습 로그 한 줄로
export function toLogLine(log: ForgeLog): LogLine {
  switch (log.type) {
    case 'attend':
      return {
        text: `synced · +${formatGold(log.reward)} cr · streak ${log.streak}d`,
        note: '출석',
        tone: 'gold',
      }
    case 'forge':
      return {
        text: `new_checkpoint('${toCheckpointName(log.weapon)}') · channel=${log.weapon.rarity.toLowerCase()}`,
        note: `무기 만들기: ${log.weapon.name}${log.newDiscovery ? ' (도감 새로 채움)' : ''}`,
        tone: 'info',
      }
    case 'enhance':
      return ENHANCE_LINE[log.result](log)
    case 'sell':
      return {
        text: `deleted ${toCheckpointName(log.weapon)} (epoch ${log.weapon.level}) · freed +${formatGold(log.price)} cr`,
        note: '팔기',
        tone: 'gold',
      }
    case 'awaken':
      return {
        text: `★ upgraded ${toCheckpointName(log.from)} → ${toCheckpointName(log.weapon)} (${log.weapon.rarity.toLowerCase()}, epoch ${log.weapon.level})`,
        note: `각성: ${log.weapon.name}`,
        tone: 'epic',
      }
    case 'pin':
      return {
        text: `default = '${toCheckpointName(log.weapon)}'`,
        note: '대표 무기',
        tone: 'info',
      }
    case 'lock':
      return {
        text: `${toCheckpointName(log.weapon)}.protected = ${log.weapon.locked ? 'True' : 'False'}`,
        note: log.weapon.locked ? '무기 잠금 (팔 수 없음)' : '무기 잠금 풀기',
        tone: 'info',
      }
    case 'mastery':
      return {
        text: `★ mastered ${toCheckpointName(log.weapon)} · account score +${log.bonusText}`,
        note: '일반 무기 첫 +20: 계정 전투력 보너스가 올랐다',
        tone: 'epic',
      }
    case 'duel':
      return {
        text: `evaluate: ${toEvaluateWord(log.duel.result)} (${log.duel.myScore} vs ${log.duel.opponentScore}) · +${formatGold(log.duel.rewardGold)} cr`,
        note: `결투 (${toOpponentName(log.duel)})`,
        tone: toEvaluateTone(log.duel.result),
      }
    case 'error':
      return { text: `RuntimeError: ${log.message}`, note: '', tone: 'bad' }
  }
}
