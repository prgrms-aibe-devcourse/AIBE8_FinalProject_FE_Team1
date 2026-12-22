import type { ForgeChances, ForgeWeapon } from '../api/forge'
import { RARITIES } from '../domains/game/forge/roster'
import { formatGold, type ForgeState } from '../domains/game/forge/useForge'
import { ForgeWeaponArt } from './ForgeWeaponArt'
import styles from './Forge.module.css'

type ForgeArmoryProps = {
  // ForgeScreen이 넘겨주는 대장간 데이터와 버튼 동작
  forge: ForgeState
}

// 대장간 탭 (#207). 왼쪽: 고른 무기 큰 그림과 버튼(강화·대표·각성·팔기) / 오른쪽: 무기고 칸과 [무기 만들기]
export function ForgeArmory({ forge }: ForgeArmoryProps) {
  const { catalog, weapons, selectedWeapon } = forge
  const forgeCost = catalog?.forgeCost ?? 0
  const weaponLimit = catalog?.weaponLimit ?? 0

  return (
    <div className={styles.armory}>
      <section className={styles.detail}>
        {/* [React] 조건 ? A : B: 고른 무기가 있으면 큰 그림과 버튼, 없으면 안내 */}
        {selectedWeapon === undefined ? (
          <p className={styles.message}>
            무기를 만들거나 무기고에서 골라 주세요.
          </p>
        ) : (
          <WeaponDetail forge={forge} weapon={selectedWeapon} />
        )}
      </section>

      <section className={styles.inventory}>
        <div className={styles.inventoryHeader}>
          <span>
            무기고 {weapons.length} / {weaponLimit}
          </span>
          <button
            type="button"
            className={styles.primaryButton}
            disabled={forge.isBusy || weapons.length >= weaponLimit}
            onClick={() => void forge.forge()}
          >
            무기 만들기 ({formatGold(forgeCost)}G)
          </button>
        </div>
        <ul className={styles.weaponGrid}>
          {/* [React] map: 무기고의 무기마다 작은 칸. 누르면 그 무기를 골라 왼쪽에 크게 보인다 */}
          {weapons.map((weapon) => (
            <li key={weapon.id}>
              <button
                type="button"
                className={`${styles.weaponCell} ${weapon.id === selectedWeapon?.id ? styles.selected : ''}`}
                onClick={() => forge.select(weapon.id)}
              >
                <ForgeWeaponArt
                  kind={weapon.kind}
                  level={weapon.level}
                  rarity={weapon.rarity}
                />
                <span className={styles.cellName}>
                  {weapon.representative && '★ '}+{weapon.level} {weapon.name}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}

type WeaponDetailProps = {
  forge: ForgeState
  // 무기고에서 고른 무기
  weapon: ForgeWeapon
}

// 고른 무기 한 자루: 큰 그림, 이름·희귀도·전투력, 다음 강화 확률, 버튼들
function WeaponDetail({ forge, weapon }: WeaponDetailProps) {
  const rarity = RARITIES[weapon.rarity]
  const chanceTotal = forge.catalog?.chanceTotal ?? 1000

  return (
    <>
      <div className={styles.bigArt}>
        <ForgeWeaponArt
          kind={weapon.kind}
          level={weapon.level}
          rarity={weapon.rarity}
          animate
        />
      </div>
      <div className={styles.detailInfo}>
        <span className={styles.rarity} style={{ color: rarity.color }}>
          {rarity.label}
          {weapon.representative && ' · 대표 무기'}
        </span>
        <h2 className={styles.weaponName}>
          +{weapon.level} {weapon.name}
        </h2>
        <p className={styles.message}>
          전투력 {formatGold(weapon.power)} · 최고 +{weapon.bestLevel}
        </p>

        {/* [React] &&: 더 강화할 수 있을 때만(+20 아님) 다음 강화 비용과 확률 */}
        {weapon.nextCost !== null && weapon.nextChances !== null && (
          <ChanceBar chances={weapon.nextChances} total={chanceTotal} />
        )}

        <div className={styles.actions}>
          {weapon.nextCost !== null && (
            <button
              type="button"
              className={styles.primaryButton}
              disabled={forge.isBusy}
              onClick={() => void forge.enhance(weapon.id)}
            >
              강화 ({formatGold(weapon.nextCost)}G)
            </button>
          )}
          {weapon.awakenable && (
            <button
              type="button"
              className={styles.primaryButton}
              disabled={forge.isBusy}
              onClick={() => void forge.awaken(weapon.id)}
            >
              각성
            </button>
          )}
          {!weapon.representative && (
            <button
              type="button"
              className={styles.button}
              disabled={forge.isBusy}
              onClick={() => void forge.changeRepresentative(weapon.id)}
            >
              대표 무기로
            </button>
          )}
          {!weapon.representative && (
            <button
              type="button"
              className={styles.button}
              disabled={forge.isBusy}
              onClick={() => void forge.sell(weapon.id)}
            >
              팔기 ({formatGold(weapon.sellPrice)}G)
            </button>
          )}
        </div>
      </div>
    </>
  )
}

type ChanceBarProps = {
  chances: ForgeChances
  // 확률을 나누는 수 (천분율이면 1000)
  total: number
}

// 다음 강화 결과별 확률 한 줄. 예) 성공 95% · 유지 5% · 하락 0% · 파괴 0%
function ChanceBar({ chances, total }: ChanceBarProps) {
  const toPercent = (value: number) =>
    `${Number(((value * 100) / total).toFixed(1))}%`
  return (
    <p className={styles.chances}>
      <span className={styles.good}>성공 {toPercent(chances.success)}</span>
      <span>유지 {toPercent(chances.keep)}</span>
      <span className={styles.warn}>하락 {toPercent(chances.down)}</span>
      <span className={styles.bad}>파괴 {toPercent(chances.destroy)}</span>
    </p>
  )
}
