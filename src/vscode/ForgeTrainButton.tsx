import { formatGold, type ForgeState } from '../domains/game/forge/useForge'
import { PROGRESS_STEPS, type ForgeTrain } from './useForgeTrain'
import styles from './ForgeNotebook.module.css'

type ForgeTrainButtonProps = {
  forge: ForgeState
  // useForgeTrain이 돌려준 값. 부모도 진행 상태를 보여 줘야 해서 부모가 만들어 넘긴다
  training: ForgeTrain
}

// 강화 버튼 (#212). 탭의 강화 셀과 작은 창이 같이 쓴다 (#252)
export function ForgeTrainButton({ forge, training }: ForgeTrainButtonProps) {
  const weapon = forge.selectedWeapon
  return (
    <button
      ref={training.trainRef}
      type="button"
      className={`${styles.widget} ${styles.train}`}
      disabled={
        weapon === undefined ||
        training.isMaxed ||
        training.isTraining ||
        forge.isBusy
      }
      onClick={() => void training.train()}
    >
      {/* 학습 중이면 버튼 아래쪽에 막대가 차오른다 */}
      <span
        className={styles.trainBar}
        style={{
          width: `${((training.progress ?? 0) / PROGRESS_STEPS) * 100}%`,
        }}
      />
      <i
        className={`codicon ${training.isTraining ? 'codicon-loading codicon-modifier-spin' : 'codicon-play'}`}
      />
      {training.isTraining ? 'Training…' : 'Train 1 epoch'}
      <small>
        {weapon?.nextCost === null || weapon === undefined
          ? 'max'
          : `${formatGold(weapon.nextCost)} cr`}
      </small>
    </button>
  )
}
