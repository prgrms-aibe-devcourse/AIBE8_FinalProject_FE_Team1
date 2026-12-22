import { RARITIES } from '../domains/game/forge/roster'
import { formatGold, type ForgeState } from '../domains/game/forge/useForge'
import { ForgeWeaponArt } from './ForgeWeaponArt'
import { toCheckpointName } from './forgeNotebookText'
import { Code, NotebookCell } from './NotebookCell'
import styles from './ForgeNotebook.module.css'

type CellProps = {
  // ForgeScreen이 넘겨주는 대장간 데이터와 버튼 동작
  forge: ForgeState
}

// 무기고 셀 (#212): ckpts = list_checkpoints() 의 출력이 DataFrame 표.
// 한 줄이 무기 하나. 누르면 그 무기를 골라 아래 셀(그림·강화)이 그 무기를 가리킨다
export function ForgeCheckpointsCell({ forge }: CellProps) {
  const { weapons, selectedWeapon, catalog } = forge
  const weaponLimit = catalog?.weaponLimit ?? 0

  return (
    <NotebookCell
      count={2}
      source={
        <>
          <Code tone="var">ckpts</Code> ={' '}
          <Code tone="fn">list_checkpoints</Code>
          (){'   '}
          <Code tone="cm"># 무기고: 줄을 누르면 그 무기를 고른다</Code>
          {'\n'}
          <Code tone="var">ckpts</Code>
        </>
      }
    >
      <div className={styles.tableScroll}>
        <table className={styles.dataFrame}>
          <thead>
            <tr>
              <th />
              {/* 마우스를 올리면 게임 용어가 보인다 */}
              <th title="무기 이름">name</th>
              <th title="희귀도">channel</th>
              <th title="강화 단계 (+N)">epoch</th>
              <th title="전투력">score</th>
              <th title="대표 무기">default</th>
            </tr>
          </thead>
          <tbody>
            {/* [React] map: 무기마다 표 한 줄. 고른 무기는 파란 줄 */}
            {weapons.map((weapon, index) => (
              <tr
                key={weapon.id}
                className={
                  weapon.id === selectedWeapon?.id ? styles.selectedRow : ''
                }
                onClick={() => forge.select(weapon.id)}
              >
                <td className={styles.index}>{index}</td>
                <td>{toCheckpointName(weapon)}</td>
                <td>
                  <span
                    className={`${styles.channel} ${styles[weapon.rarity]}`}
                  >
                    {weapon.rarity.toLowerCase()}
                  </span>
                </td>
                <td>{weapon.level}</td>
                <td>{weapon.power}</td>
                <td>{weapon.representative ? 'True' : 'False'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className={styles.dim}>
        {weapons.length} rows × 5 columns · limit {weaponLimit}
      </p>
      <button
        type="button"
        className={styles.smallButton}
        disabled={forge.isBusy || weapons.length >= weaponLimit}
        onClick={() => void forge.forge()}
      >
        <i className="codicon codicon-add" /> new_checkpoint()
        <small>{formatGold(catalog?.forgeCost ?? 0)} cr</small>
      </button>
    </NotebookCell>
  )
}

// 고른 무기 셀 (#212): model.sample() 의 출력 그림이 무기 그림, 옆에 epoch·score 같은 값
export function ForgeSampleCell({ forge }: CellProps) {
  const weapon = forge.selectedWeapon
  const chanceTotal = forge.catalog?.chanceTotal ?? 1000
  const toPercent = (value: number) =>
    `${Number(((value * 100) / chanceTotal).toFixed(1))}%`

  return (
    <NotebookCell
      count={3}
      isFocused
      source={
        <>
          <Code tone="var">model</Code> = <Code tone="var">ckpts</Code>.
          <Code tone="fn">load</Code>(
          <Code tone="str">
            '{weapon === undefined ? '' : toCheckpointName(weapon)}'
          </Code>
          ){'\n'}
          <Code tone="var">model</Code>.<Code tone="fn">sample</Code>(){'   '}
          <Code tone="cm"># 고른 무기의 그림과 정보</Code>
        </>
      }
    >
      {/* [React] 조건 ? A : B: 고른 무기가 없으면 파이썬 오류처럼 안내 */}
      {weapon === undefined ? (
        <span className={styles.bad}>
          KeyError: no checkpoint selected{'   '}
          <span className={styles.note}># 무기를 만들거나 표에서 고르세요</span>
        </span>
      ) : (
        <div className={styles.figureRow}>
          <figure className={styles.figure}>
            <ForgeWeaponArt
              kind={weapon.kind}
              level={weapon.level}
              rarity={weapon.rarity}
              animate
            />
            <figcaption>Figure 1 · sample @ epoch {weapon.level}</figcaption>
          </figure>
          <dl className={styles.stats}>
            <dt>name</dt>
            <dd>
              {toCheckpointName(weapon)}{' '}
              <span className={styles.note}># {weapon.name}</span>
            </dd>
            <dt>epoch</dt>
            <dd>
              {weapon.level} / 20{' '}
              <span className={styles.note}># +{weapon.level} 강화</span>
            </dd>
            <dt>score</dt>
            <dd>
              {formatGold(weapon.power)}{' '}
              <span className={styles.note}># 전투력</span>
            </dd>
            <dt>best</dt>
            <dd>
              epoch {weapon.bestLevel}{' '}
              <span className={styles.note}># 최고 단계</span>
            </dd>
            <dt>channel</dt>
            <dd>
              '{weapon.rarity.toLowerCase()}'{' '}
              <span className={styles.note}>
                # {RARITIES[weapon.rarity].label}
              </span>
            </dd>
            <dt>default</dt>
            <dd>
              {weapon.representative ? 'True' : 'False'}{' '}
              <span className={styles.note}># 대표 무기</span>
            </dd>
          </dl>
          {/* [React] &&: 더 학습할 수 있을 때만(+20 아님) 다음 epoch 결과 확률 */}
          {weapon.nextChances !== null && (
            <p className={styles.odds}>
              <span className={styles.note}># 다음 강화 확률</span>
              <br />
              <span className={styles.good}>
                success {toPercent(weapon.nextChances.success)}
              </span>
              {' · '}no change {toPercent(weapon.nextChances.keep)}
              {' · '}
              <span className={styles.warn}>
                down {toPercent(weapon.nextChances.down)}
              </span>
              {' · '}
              <span className={styles.bad}>
                crashed {toPercent(weapon.nextChances.destroy)}
              </span>
            </p>
          )}
        </div>
      )}
    </NotebookCell>
  )
}
