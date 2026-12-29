import { useRef } from 'react'
import type { ForgeState } from '../domains/game/forge/useForge'
import { ForgeLogList } from './ForgeLogList'
import { ForgeTrainButton } from './ForgeTrainButton'
import { toCheckpointName } from './forgeNotebookText'
import { Code, NotebookCell } from './NotebookCell'
import { play, type Motion } from './playMotion'
import { PROGRESS_STEPS, useForgeTrain } from './useForgeTrain'
import styles from './ForgeNotebook.module.css'

// 각성: 보라 빛이 바깥으로 퍼진다
const AWAKEN_MOTION: Motion = {
  keyframes: [
    { boxShadow: '0 0 0 0 rgba(177, 128, 215, 0.9)' },
    { boxShadow: '0 0 0 26px rgba(177, 128, 215, 0)' },
  ],
  options: { duration: 700, easing: 'ease-out' },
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

// 강화 셀 (#212): model.train(epochs=1). 노트북의 위젯 버튼 3개(Train·Upgrade·Set as default)와 진행 막대, 학습 로그.
// 가장 많이 누르는 강화 버튼을 가장 크게 두고, 누를 때마다 막대가 차오른 뒤 결과마다 다른 움직임을 보여 준다
export function ForgeTrainCell({ forge }: ForgeTrainCellProps) {
  const weapon = forge.selectedWeapon
  const training = useForgeTrain(forge)
  const { progress, isTraining, isMaxed } = training
  // [React] useRef: 움직임을 재생할 버튼. 화면을 다시 그릴 필요가 없어서 state가 아니다
  const awakenRef = useRef<HTMLButtonElement>(null)
  // 고른 무기가 각성할 수 있는 +20인지. 아니면 각성 버튼을 봉인된 모습으로 그린다
  const isAwakenReady = weapon?.awakenable === true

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
            # 결과: success 성공 · jump 두 단계 성공 · no change 유지 · down
            하락 · crashed 파괴
          </Code>
          {'\n'}
          <Code tone="cm">
            # Upgrade to v2 = +20 각성 · Set as default = 대표 무기
          </Code>
        </>
      }
    >
      <div className={styles.widgets}>
        <ForgeTrainButton forge={forge} training={training} />

        <button
          ref={awakenRef}
          type="button"
          // [React] 조건 ? A : B: +20 무기를 고르면 봉인 모습에서 빛나는 모습으로 바뀌고, 그 순간 봉인이 풀리는 움직임이 한 번 나온다
          className={`${styles.widget} ${isAwakenReady ? styles.awaken : styles.sealed}`}
          disabled={!isAwakenReady || forge.isBusy}
          onClick={() => void handleAwaken()}
        >
          <i
            className={`codicon ${isAwakenReady ? 'codicon-sparkle-filled' : 'codicon-lock'}`}
          />
          Upgrade to v2
          <small>
            {/* +20인데도 각성할 수 없으면 더 높은 희귀도가 없는 무기(레전더리·특별)다 */}
            {isAwakenReady ? '각성' : isMaxed ? '최종 등급' : 'epoch 20에서'}
          </small>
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
      <ForgeLogList logs={forge.logs} />
    </NotebookCell>
  )
}
