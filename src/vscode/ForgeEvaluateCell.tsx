import {
  formatGold,
  formatPowerBonus,
  type ForgeState,
} from '../domains/game/forge/useForge'
import {
  toCheckpointName,
  toEvaluateTone,
  toEvaluateWord,
} from './forgeNotebookText'
import { Code, NotebookCell } from './NotebookCell'
import styles from './ForgeNotebook.module.css'

// 최근 결투를 몇 줄까지 보여 줄지
const RECENT_DUEL_ROWS = 5

type ForgeEvaluateCellProps = {
  // ForgeScreen이 넘겨주는 대장간 데이터와 버튼 동작
  forge: ForgeState
}

// 결투 셀 (#212): evaluate(default, baseline). 대표 무기와 더미(무기 전투력이 같다)가 겨룬다.
// 계정 전투력 보너스는 내 점수에만 붙어서, 보너스가 쌓일수록 잘 이긴다.
// 버튼을 누르면 한 판, 아래 표에 최근 결투가 평가 결과처럼(better·tie·worse) 쌓인다
export function ForgeEvaluateCell({ forge }: ForgeEvaluateCellProps) {
  const { profile, weapons, duels, catalog } = forge
  const representative = weapons.find((weapon) => weapon.representative)
  if (profile === undefined) {
    return null
  }

  return (
    <NotebookCell
      count={5}
      source={
        <>
          <Code tone="var">report</Code> = <Code tone="fn">evaluate</Code>(
          <Code tone="var">ckpts</Code>.<Code tone="var">default</Code>,{' '}
          <Code tone="var">baseline</Code>=<Code tone="str">'dummy'</Code>)
          {'   '}
          <Code tone="cm">
            # 결투: 대표 무기(default)로 더미와 겨룬다. better 승 · tie 무 ·
            worse 패
          </Code>
        </>
      }
    >
      {/* [React] 조건 ? A : B: 대표 무기가 없으면 파이썬 오류처럼 안내 */}
      {representative === undefined ? (
        <span className={styles.bad}>
          ValueError: no default checkpoint{'   '}
          <span className={styles.note}>
            # 무기를 만들거나 Set as default를 누르세요
          </span>
        </span>
      ) : (
        <div className={styles.evaluateRow}>
          <button
            type="button"
            className={`${styles.widget} ${styles.evaluate}`}
            disabled={forge.isBusy || profile.remainingDuels === 0}
            onClick={() => void forge.duel()}
          >
            <i className="codicon codicon-beaker" />
            Evaluate vs baseline
            <small>{profile.remainingDuels} runs left today</small>
          </button>
          <span className={styles.dim}>
            {toCheckpointName(representative)} · score{' '}
            {formatGold(representative.power)}
            {/* [React] &&: 계정 보너스가 있을 때만 점수 옆에 붙인다 */}
            {catalog !== undefined && profile.powerBonus > 0 && (
              <> (+{formatPowerBonus(profile.powerBonus, catalog)})</>
            )}{' '}
            · record {profile.duelWins}W {profile.duelDraws}D{' '}
            {profile.duelLosses}L
          </span>
        </div>
      )}

      {duels.length > 0 && (
        <div className={styles.tableScroll}>
          <table className={styles.dataFrame}>
            <thead>
              <tr>
                <th>result</th>
                <th>model</th>
                <th>score</th>
                <th>baseline</th>
                <th>credits</th>
              </tr>
            </thead>
            <tbody>
              {/* [React] map: 최근 결투 한 판마다 한 줄 */}
              {duels.slice(0, RECENT_DUEL_ROWS).map((duel) => (
                <tr key={duel.id}>
                  <td className={styles[toEvaluateTone(duel.result)]}>
                    {toEvaluateWord(duel.result)}
                  </td>
                  <td>
                    {toCheckpointName(duel.myWeapon)}@{duel.myWeapon.level}
                  </td>
                  <td>{duel.myScore}</td>
                  <td>{duel.opponentScore}</td>
                  <td>+{formatGold(duel.rewardGold)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </NotebookCell>
  )
}
