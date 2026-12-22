import { TYPES, WEAPONS } from '../domains/game/forge/roster'
import {
  toCollectionKey,
  useForgeCollection,
} from '../domains/game/forge/useForgeCollection'
import { ForgeWeaponArt } from './ForgeWeaponArt'
import styles from './Forge.module.css'

// 모습 5가지를 대표하는 단계 (+1, +6, +11, +16, +20)
const FORM_LEVELS = [1, 6, 11, 16, 20]

// 도감 탭 (#207). 종류(검·도끼·…)마다 무기 한 줄, 한 줄에 모습 5칸.
// 모은 칸은 그림과 그 모습 이름, 아직 모르는 칸은 검은 그림자와 ???
export function ForgeCollectionPanel() {
  const collection = useForgeCollection()

  if (collection.isLoading) {
    return <p className={styles.message}>도감을 불러오는 중입니다.</p>
  }
  if (collection.errorMessage !== undefined) {
    return <p className={styles.bad}>{collection.errorMessage}</p>
  }

  return (
    <section className={styles.panel}>
      <p className={styles.message}>
        모은 모습 {collection.discovered.size} / {collection.total}
      </p>
      {/* [React] map: 무기 종류마다 제목과 그 종류의 무기 줄들 */}
      {TYPES.map(([type, label]) => (
        <div key={type}>
          <h3 className={styles.typeTitle}>{label}</h3>
          {/* [React] map: 무기 하나마다 한 줄. 줄 안에서 다시 map으로 모습 5칸 */}
          {WEAPONS.filter((weapon) => weapon.type === type).map((weapon) => (
            <div key={weapon.code} className={styles.collectionRow}>
              {FORM_LEVELS.map((level, tier) => {
                const isFound = collection.discovered.has(
                  toCollectionKey(weapon.code, tier),
                )
                return (
                  <figure key={level} className={styles.collectionCell}>
                    <ForgeWeaponArt
                      kind={weapon.code}
                      level={level}
                      rarity={weapon.rarity}
                      silhouette={!isFound}
                    />
                    <figcaption>
                      {isFound ? weapon.forms[tier] : '???'}
                    </figcaption>
                  </figure>
                )
              })}
            </div>
          ))}
        </div>
      ))}
    </section>
  )
}
