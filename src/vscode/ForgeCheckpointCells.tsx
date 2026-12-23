import { useEffect, useState } from 'react'
import type { ForgeRarity, ForgeWeapon } from '../api/forge'
import { RARITIES } from '../domains/game/forge/roster'
import {
  formatGold,
  formatPowerBonus,
  type ForgeState,
} from '../domains/game/forge/useForge'
import { ForgeWeaponArt } from './ForgeWeaponArt'
import { toCheckpointName } from './forgeNotebookText'
import { Code, NotebookCell } from './NotebookCell'
import styles from './ForgeNotebook.module.css'

// 팔기 버튼을 한 번 누른 뒤 확인을 기다리는 시간
const SELL_CONFIRM_MS = 2500

// 막 뽑은 +1이어도 바로 팔지 않고 한 번 더 묻는 귀한 희귀도
const PRECIOUS_RARITIES: ForgeRarity[] = ['EPIC', 'LEGENDARY', 'SPECIAL']

// 팔기 전에 한 번 더 눌러 확인받을 무기인지: 한 번이라도 강화했거나 희귀도가 높은 무기
function needsSellConfirm(weapon: ForgeWeapon) {
  return weapon.level > 1 || PRECIOUS_RARITIES.includes(weapon.rarity)
}

type CellProps = {
  // ForgeScreen이 넘겨주는 대장간 데이터와 버튼 동작
  forge: ForgeState
}

// 무기고 셀 (#212): ckpts = list_checkpoints() 의 출력이 DataFrame 표.
// 한 줄이 무기 하나. 누르면 그 무기를 골라 아래 셀(그림·강화)이 그 무기를 가리키고, 줄 끝의 Delete로 바로 판다.
// 자물쇠를 누르면 잠기고, 잠근 무기는 팔 수 없다
export function ForgeCheckpointsCell({ forge }: CellProps) {
  const { weapons, selectedWeapon, catalog } = forge
  const weaponLimit = catalog?.weaponLimit ?? 0
  const forgeCost = catalog?.forgeCost ?? 0
  const isFull = weapons.length >= weaponLimit
  // [React] useState: 팔기를 한 번 누른 무기 id. 같은 무기를 한 번 더 누르면 판다 (실수로 팔지 않게)
  const [sellArmedId, setSellArmedId] = useState<number>()
  // [React] useState: 판 금액이 떠오르는 글자. id가 바뀔 때마다 새로 떠오른다
  const [soldPop, setSoldPop] = useState<{ id: number; text: string }>()

  // [React] useEffect + [sellArmedId]: 팔기를 한 번 누르고 잠시 안 누르면 다시 처음 상태로
  useEffect(() => {
    if (sellArmedId === undefined) {
      return
    }
    const timer = setTimeout(() => setSellArmedId(undefined), SELL_CONFIRM_MS)
    return () => clearTimeout(timer)
  }, [sellArmedId])

  // Delete를 누르면: 막 뽑은 +1 일반·희귀는 바로 팔고(뽑고 파는 일이 잦다), 강화했거나 에픽 이상인 무기는 한 번 더 눌러야 판다
  const handleSell = async (weapon: ForgeWeapon) => {
    if (needsSellConfirm(weapon) && sellArmedId !== weapon.id) {
      setSellArmedId(weapon.id)
      return
    }
    setSellArmedId(undefined)
    // 서버가 거절하면 undefined. 팔렸을 때만 받은 값을 띄운다
    const price = await forge.sell(weapon)
    if (price !== undefined) {
      setSoldPop({ id: Date.now(), text: `+${formatGold(price)} cr` })
    }
  }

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
      {/* 만들기 버튼은 표 위에 둔다: 무기 수가 바뀌어 표가 길어지거나 짧아져도 버튼 자리가 그대로라 계속 누를 수 있다 */}
      <div className={styles.forgeRow}>
        <button
          type="button"
          className={styles.smallButton}
          disabled={forge.isBusy || isFull}
          onClick={() => void forge.forge()}
        >
          <i className="codicon codicon-add" /> new_checkpoint()
          <small>{formatGold(forgeCost)} cr</small>
          {/* [React] key가 바뀔 때마다 새 글자로 다시 그려져서 떠오르는 움직임이 처음부터 재생된다 */}
          {soldPop !== undefined && (
            <span key={soldPop.id} className={styles.soldPop}>
              {soldPop.text}
            </span>
          )}
        </button>
        {/* [React] &&: 무기고가 가득 찼을 때만 이유를 버튼 옆에 알려 준다 */}
        {isFull && (
          <span className={styles.note}>
            # 무기고가 가득 찼다 ({weaponLimit}자루). Delete로 팔면 새로 만들 수
            있다
          </span>
        )}
      </div>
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
              <th title="잠금: 잠근 무기는 팔 수 없다">lock</th>
              <th title="팔기">delete</th>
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
                {/* index는 0부터 세므로 1을 더해 1번부터 보여 준다 */}
                <td className={styles.index}>{index + 1}</td>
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
                <td>
                  <button
                    type="button"
                    className={`${styles.rowLock} ${weapon.locked ? styles.locked : ''}`}
                    disabled={forge.isBusy}
                    // 아이콘만 있는 버튼이라 누르면 무엇을 하는지 글자로도 알려 준다
                    title={weapon.locked ? '잠금 풀기' : '잠그기 (팔기 방지)'}
                    aria-label={`${toCheckpointName(weapon)} 잠금`}
                    aria-pressed={weapon.locked}
                    // [React] stopPropagation: 버튼 클릭이 줄 클릭(무기 고르기)으로 번지지 않게 막는다
                    onClick={(event) => {
                      event.stopPropagation()
                      setSellArmedId(undefined)
                      void forge.toggleLock(weapon)
                    }}
                  >
                    {/* [React] 조건 ? A : B: 잠갔으면 닫힌 자물쇠, 아니면 열린 자물쇠 */}
                    <i
                      className={`codicon ${weapon.locked ? 'codicon-lock' : 'codicon-unlock'}`}
                    />
                  </button>
                </td>
                <td>
                  <button
                    type="button"
                    className={`${styles.rowDelete} ${sellArmedId === weapon.id ? styles.armed : ''}`}
                    // 잠근 무기는 팔기 버튼이 눌리지 않는다
                    disabled={forge.isBusy || weapon.locked}
                    title={weapon.locked ? '잠근 무기는 팔 수 없다' : undefined}
                    onClick={(event) => {
                      event.stopPropagation()
                      void handleSell(weapon)
                    }}
                  >
                    <i className="codicon codicon-trash" />
                    {/* [React] 조건 ? A : B: 한 번 누른 줄이면 확인 글자 */}
                    {sellArmedId === weapon.id ? 'Confirm' : 'Delete'}
                    <small>+{formatGold(weapon.sellPrice)} cr</small>
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className={styles.dim}>
        {weapons.length} rows × 7 columns · limit {weaponLimit}
      </p>
    </NotebookCell>
  )
}

// 고른 무기 셀 (#212): model.sample() 의 출력 그림이 무기 그림, 옆에 epoch·score 같은 값
export function ForgeSampleCell({ forge }: CellProps) {
  const { selectedWeapon: weapon, catalog, profile } = forge
  const chanceTotal = catalog?.chanceTotal ?? 1000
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
            {/* [React] &&: 규칙표와 내 정보를 받았을 때만 계정 보너스 줄 */}
            {catalog !== undefined && profile !== undefined && (
              <>
                <dt>bonus</dt>
                <dd>
                  +{formatPowerBonus(profile.powerBonus, catalog)}{' '}
                  <span className={styles.note}>
                    # 계정 전투력 (일반 무기 첫 +20마다 +
                    {formatPowerBonus(catalog.powerBonusPerMastery, catalog)})
                  </span>
                </dd>
              </>
            )}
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
              {' · '}
              <span className={styles.gold}>
                jump +2 {toPercent(weapon.nextChances.jump)}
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
