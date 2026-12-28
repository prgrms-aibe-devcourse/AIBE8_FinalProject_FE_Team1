import { useEffect, useRef, useState } from 'react'
import type { EnhanceResult } from '../api/forge'
import type { ForgeState } from '../domains/game/forge/useForge'
import { play, SHAKE, type Motion } from './playMotion'

// 강화 연출 시간. 서버 응답이 더 빨라도 진행 막대가 이만큼은 찬다
const TRAIN_MS = 700
// 진행 막대 칸 수 (tqdm처럼 10칸)
export const PROGRESS_STEPS = 10

// 강화 결과마다 다른 움직임: 성공은 초록 물결, 도약은 금빛 큰 물결, 유지는 살짝 밀림, 하락은 노랗게 흔들림, 파괴는 빨갛게 크게 흔들림
const RESULT_MOTION: Record<EnhanceResult, Motion> = {
  SUCCESS: {
    keyframes: [
      { boxShadow: '0 0 0 0 rgba(115, 201, 145, 0.8)' },
      { boxShadow: '0 0 0 18px rgba(115, 201, 145, 0)' },
    ],
    options: { duration: 600, easing: 'ease-out' },
  },
  JUMP: {
    keyframes: [
      {
        boxShadow: '0 0 0 0 rgba(232, 199, 124, 0.95)',
        filter: 'brightness(1.8)',
      },
      {
        boxShadow: '0 0 0 30px rgba(232, 199, 124, 0)',
        filter: 'brightness(1)',
      },
    ],
    options: { duration: 900, easing: 'ease-out' },
  },
  KEEP: {
    keyframes: [
      { transform: 'translateX(0)' },
      { transform: 'translateX(4px)' },
      { transform: 'translateX(0)' },
    ],
    options: { duration: 300 },
  },
  DOWN: {
    keyframes: SHAKE.map((frame) => ({ ...frame, backgroundColor: '#8a6d00' })),
    options: { duration: 450 },
  },
  DESTROY: {
    keyframes: SHAKE.map((frame) => ({ ...frame, backgroundColor: '#8f1f1f' })),
    options: { duration: 650, iterations: 1 },
  },
}

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

// 강화 버튼 하나의 동작 (#212). 탭의 강화 셀과 작은 창이 같이 쓴다 (#252).
// - progress: 진행 막대 칸 수. undefined면 학습 중이 아니다
// - trainRef: 결과마다 다른 움직임을 재생할 버튼
export function useForgeTrain(forge: ForgeState) {
  const weapon = forge.selectedWeapon
  // [React] useState: 진행 막대 칸 수. 바뀔 때마다 막대가 다시 그려진다
  const [progress, setProgress] = useState<number>()
  // [React] useRef: 움직임을 재생할 버튼. 화면을 다시 그릴 필요가 없어서 state가 아니다
  const trainRef = useRef<HTMLButtonElement>(null)
  // 진행 막대를 채우는 타이머. 화면이 닫히면 멈춰야 해서 기억해 둔다
  const timerRef = useRef<ReturnType<typeof setInterval>>(undefined)

  // [React] useEffect + []: 화면이 닫힐 때 진행 막대 타이머를 멈춘다
  useEffect(() => () => clearInterval(timerRef.current), [])

  const isTraining = progress !== undefined
  const isMaxed = weapon !== undefined && weapon.nextCost === null

  // Train을 누르면: 막대가 0.7초 동안 차오르고, 서버 결과가 오면 결과에 맞는 움직임을 재생한다
  const train = async () => {
    if (weapon === undefined || isTraining) {
      return
    }
    setProgress(0)
    timerRef.current = setInterval(() => {
      // [React] setState(이전 값 => 새 값): 한 칸씩 채우되 10칸에서 멈춘다
      setProgress((previous) =>
        previous === undefined
          ? previous
          : Math.min(PROGRESS_STEPS, previous + 1),
      )
    }, TRAIN_MS / PROGRESS_STEPS)
    const [result] = await Promise.all([forge.enhance(weapon), wait(TRAIN_MS)])
    clearInterval(timerRef.current)
    setProgress(undefined)
    if (result !== undefined) {
      play(trainRef.current, RESULT_MOTION[result])
    }
  }

  return { progress, isTraining, isMaxed, trainRef, train }
}

export type ForgeTrain = ReturnType<typeof useForgeTrain>
