import { useEffect, useRef, useState } from 'react'
import type { EnhanceResult } from '../api/forge'
import { formatGold, type ForgeState } from '../domains/game/forge/useForge'
import { toCheckpointName, toLogLine } from './forgeNotebookText'
import { Code, NotebookCell } from './NotebookCell'
import styles from './ForgeNotebook.module.css'

// 강화 연출 시간. 서버 응답이 더 빨라도 진행 막대가 이만큼은 찬다
const TRAIN_MS = 700
// 진행 막대 칸 수 (tqdm처럼 10칸)
const PROGRESS_STEPS = 10
// 팔기 버튼을 한 번 누른 뒤 확인을 기다리는 시간
const SELL_CONFIRM_MS = 2500

// 버튼에 한 번 재생하는 움직임 (Web Animations API: element.animate)
type Motion = {
  keyframes: Keyframe[]
  options: KeyframeAnimationOptions
}

const SHAKE: Keyframe[] = [
  { transform: 'translateX(0)' },
  { transform: 'translateX(-6px)' },
  { transform: 'translateX(6px)' },
  { transform: 'translateX(-6px)' },
  { transform: 'translateX(6px)' },
  { transform: 'translateX(0)' },
]

// 강화 결과마다 다른 움직임: 성공은 초록 물결, 유지는 살짝 밀림, 하락은 노랗게 흔들림, 파괴는 빨갛게 크게 흔들림
const RESULT_MOTION: Record<EnhanceResult, Motion> = {
  SUCCESS: {
    keyframes: [
      { boxShadow: '0 0 0 0 rgba(115, 201, 145, 0.8)' },
      { boxShadow: '0 0 0 18px rgba(115, 201, 145, 0)' },
    ],
    options: { duration: 600, easing: 'ease-out' },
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

// 각성: 보라 빛이 바깥으로 퍼진다
const AWAKEN_MOTION: Motion = {
  keyframes: [
    { boxShadow: '0 0 0 0 rgba(177, 128, 215, 0.9)' },
    { boxShadow: '0 0 0 26px rgba(177, 128, 215, 0)' },
  ],
  options: { duration: 700, easing: 'ease-out' },
}

// 움직임을 줄이라고 설정한 사람에게는 재생하지 않는다
function play(element: HTMLElement | null, motion: Motion) {
  if (
    element === null ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    return
  }
  element.animate(motion.keyframes, motion.options)
}

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

// tqdm 진행 막대 한 줄. 예) Epoch 8/20:  40%|████      | 48/120
function toProgressText(nextEpoch: number, step: number) {
  const percent = String(step * 10).padStart(3)
  const blocks = '█'.repeat(step).padEnd(PROGRESS_STEPS, ' ')
  return `Epoch ${nextEpoch}/20: ${percent}%|${blocks}| ${step * 12}/120`
}

type ForgeTrainCellProps = {
  // ForgeScreen이 넘겨주는 대장간 데이터와 버튼 동작
  forge: ForgeState
}

// 강화 셀 (#212): model.train(epochs=1). 노트북의 위젯 버튼 3개(Train·Delete·Upgrade)와 진행 막대, 학습 로그.
// 가장 많이 누르는 강화 버튼을 가장 크게 두고, 누를 때마다 막대가 차오른 뒤 결과마다 다른 움직임을 보여 준다
export function ForgeTrainCell({ forge }: ForgeTrainCellProps) {
  const weapon = forge.selectedWeapon
  // [React] useState: 진행 막대 칸 수. undefined면 학습 중이 아니다
  const [progress, setProgress] = useState<number>()
  // [React] useState: 팔기를 한 번 누른 무기 id. 같은 무기를 한 번 더 누르면 판다 (실수로 팔지 않게)
  const [sellArmedId, setSellArmedId] = useState<number>()
  // [React] useState: 판 금액이 버튼 위로 떠오르는 글자. id가 바뀔 때마다 새로 떠오른다
  const [soldPop, setSoldPop] = useState<{ id: number; text: string }>()
  // [React] useRef: 움직임을 재생할 버튼. 화면을 다시 그릴 필요가 없어서 state가 아니다
  const trainRef = useRef<HTMLButtonElement>(null)
  const awakenRef = useRef<HTMLButtonElement>(null)
  const logRef = useRef<HTMLOListElement>(null)
  // 진행 막대를 채우는 타이머. 화면이 닫히면 멈춰야 해서 기억해 둔다
  const timerRef = useRef<ReturnType<typeof setInterval>>(undefined)

  // [React] useEffect + []: 화면이 닫힐 때 진행 막대 타이머를 멈춘다
  useEffect(() => () => clearInterval(timerRef.current), [])

  // [React] useEffect + [sellArmedId]: 팔기를 한 번 누르고 잠시 안 누르면 다시 처음 상태로
  useEffect(() => {
    if (sellArmedId === undefined) {
      return
    }
    const timer = setTimeout(() => setSellArmedId(undefined), SELL_CONFIRM_MS)
    return () => clearTimeout(timer)
  }, [sellArmedId])

  // [React] useEffect + [logs]: 로그가 쌓이면 맨 아래 줄이 보이게 스크롤한다
  useEffect(() => {
    const list = logRef.current
    if (list !== null) {
      list.scrollTop = list.scrollHeight
    }
  }, [forge.logs])

  const isTraining = progress !== undefined
  const isMaxed = weapon !== undefined && weapon.nextCost === null
  const isSellArmed = weapon !== undefined && sellArmedId === weapon.id

  // Train을 누르면: 막대가 0.7초 동안 차오르고, 서버 결과가 오면 결과에 맞는 움직임을 재생한다
  const handleTrain = async () => {
    if (weapon === undefined || isTraining) {
      return
    }
    setSellArmedId(undefined)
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

  // Delete를 누르면: 첫 번째는 확인 상태로, 같은 무기에서 한 번 더 누르면 판다
  const handleSell = async () => {
    if (weapon === undefined) {
      return
    }
    if (!isSellArmed) {
      setSellArmedId(weapon.id)
      return
    }
    setSellArmedId(undefined)
    const price = weapon.sellPrice
    await forge.sell(weapon)
    setSoldPop({ id: Date.now(), text: `+${formatGold(price)} cr` })
  }

  const handleAwaken = async () => {
    if (weapon === undefined) {
      return
    }
    play(awakenRef.current, AWAKEN_MOTION)
    await forge.awaken(weapon)
  }

  const progressText =
    weapon === undefined
      ? ''
      : isMaxed
        ? 'Epoch 20/20: 100%|██████████| done'
        : toProgressText(weapon.level + 1, progress ?? 0)

  return (
    <NotebookCell
      count={isTraining ? '*' : 4}
      isFocused
      source={
        <>
          <Code tone="var">model</Code>.<Code tone="fn">train</Code>(
          <Code tone="var">epochs</Code>=<Code tone="num">1</Code>){'   '}
          <Code tone="cm"># Train = 강화 (아래 막대가 차면 결과)</Code>
          {'\n'}
          <Code tone="cm">
            # 결과: success 성공 · no change 유지 · down 하락 · crashed 파괴
          </Code>
          {'\n'}
          <Code tone="cm">
            # Delete = 팔기 · Upgrade to v2 = +20 각성 · Set as default = 대표
            무기
          </Code>
        </>
      }
    >
      <div className={styles.widgets}>
        <button
          ref={trainRef}
          type="button"
          className={`${styles.widget} ${styles.train}`}
          disabled={
            weapon === undefined || isMaxed || isTraining || forge.isBusy
          }
          onClick={() => void handleTrain()}
        >
          {/* 학습 중이면 버튼 아래쪽에 막대가 차오른다 */}
          <span
            className={styles.trainBar}
            style={{ width: `${((progress ?? 0) / PROGRESS_STEPS) * 100}%` }}
          />
          <i
            className={`codicon ${isTraining ? 'codicon-loading codicon-modifier-spin' : 'codicon-play'}`}
          />
          {isTraining ? 'Training…' : 'Train 1 epoch'}
          <small>
            {weapon?.nextCost === null || weapon === undefined
              ? 'max'
              : `${formatGold(weapon.nextCost)} cr`}
          </small>
        </button>

        <button
          type="button"
          className={`${styles.widget} ${styles.delete} ${isSellArmed ? styles.armed : ''}`}
          disabled={
            weapon === undefined || weapon.representative || forge.isBusy
          }
          onClick={() => void handleSell()}
        >
          {/* [React] key가 바뀔 때마다 새 글자로 다시 그려져서 떠오르는 움직임이 처음부터 재생된다 */}
          {soldPop !== undefined && (
            <span key={soldPop.id} className={styles.pop}>
              {soldPop.text}
            </span>
          )}
          <i className="codicon codicon-trash" />
          {weapon?.representative
            ? 'Default (삭제 불가)'
            : isSellArmed
              ? 'Confirm delete'
              : 'Delete'}
          {weapon !== undefined && !weapon.representative && (
            <small>+{formatGold(weapon.sellPrice)} cr</small>
          )}
        </button>

        <button
          ref={awakenRef}
          type="button"
          className={`${styles.widget} ${styles.awaken}`}
          disabled={weapon === undefined || !weapon.awakenable || forge.isBusy}
          onClick={() => void handleAwaken()}
        >
          <i className="codicon codicon-sparkle" />
          Upgrade to v2
          <small>{weapon?.awakenable ? '각성' : 'epoch 20에서'}</small>
        </button>

        <button
          type="button"
          className={`${styles.widget} ${styles.pin}`}
          disabled={
            weapon === undefined || weapon.representative || forge.isBusy
          }
          onClick={() => weapon && void forge.changeRepresentative(weapon)}
        >
          <i className="codicon codicon-pinned" />
          {weapon?.representative
            ? `default = '${toCheckpointName(weapon)}'`
            : 'Set as default'}
          <small>대표 무기</small>
        </button>
      </div>

      <div className={styles.tqdm}>{progressText}</div>
      <ol ref={logRef} className={styles.log}>
        {/* [React] map: 버튼을 누른 결과마다 학습 로그 한 줄. 맨 아래가 최근 */}
        {forge.logs.map((log) => {
          const line = toLogLine(log)
          return (
            <li key={log.id} className={styles[line.tone]}>
              {line.text}
              {line.note !== '' && (
                <span className={styles.note}> # {line.note}</span>
              )}
            </li>
          )
        })}
      </ol>
    </NotebookCell>
  )
}
