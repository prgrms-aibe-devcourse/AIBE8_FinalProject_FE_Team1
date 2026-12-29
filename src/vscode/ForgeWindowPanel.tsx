import { formatGold, type ForgeState } from '../domains/game/forge/useForge'
import { ForgeLogList } from './ForgeLogList'
import { toCheckpointName } from './forgeNotebookText'
import { ForgeTrainButton } from './ForgeTrainButton'
import { ForgeWeaponArt } from './ForgeWeaponArt'
import { NewWeaponButton, SellButton } from './ForgeWeaponButtons'
import { useForgeSell } from './useForgeSell'
import { useForgeTrain } from './useForgeTrain'
import notebookStyles from './ForgeNotebook.module.css'
import styles from './ForgeWindowPanel.module.css'

type ForgeWindowPanelProps = {
  // ForgeScreen이 넘겨주는 대장간 데이터와 버튼 동작
  forge: ForgeState
}

// 작은 창의 대장간 (#252). 몰래 하기 쉽게 뽑기 · 고르기 · 강화 · 팔기만 한 화면에 담는다. 나머지는 탭 화면에서 한다.
// 위에서부터: 뽑기와 크레딧 → 무기 목록(이 칸만 스크롤) → 고른 무기 그림과 강화 버튼 → 최근 로그
export function ForgeWindowPanel({ forge }: ForgeWindowPanelProps) {
  const { weapons, selectedWeapon: weapon, profile } = forge
  const selling = useForgeSell(forge)
  const training = useForgeTrain(forge)

  return (
    <div className={styles.panel}>
      <div className={styles.header}>
        <NewWeaponButton forge={forge} soldPop={selling.soldPop} />
        <span className={notebookStyles.credits}>
          {formatGold(profile?.gold ?? 0)} cr
        </span>
      </div>

      <ul className={styles.weapons}>
        {/* [React] map: 무기마다 한 줄. 이름 쪽을 누르면 그 무기를 고르고, 고른 무기는 파란 줄 */}
        {weapons.map((item) => (
          <li
            key={item.id}
            className={`${styles.weapon} ${item.id === weapon?.id ? styles.selected : ''}`}
          >
            <button
              type="button"
              className={styles.select}
              aria-pressed={item.id === weapon?.id}
              onClick={() => forge.select(item.id)}
            >
              <span className={styles.name}>{toCheckpointName(item)}</span>
              <span
                className={`${notebookStyles.channel} ${notebookStyles[item.rarity]}`}
              >
                {item.rarity.toLowerCase()}
              </span>
              <span className={styles.level}>{item.level}</span>
            </button>
            <SellButton forge={forge} weapon={item} selling={selling} />
          </li>
        ))}
      </ul>

      <div className={styles.train}>
        {/* [React] &&: 고른 무기가 있을 때만 그림을 그린다 */}
        {weapon !== undefined && (
          <div className={styles.art}>
            <ForgeWeaponArt
              kind={weapon.kind}
              level={weapon.level}
              rarity={weapon.rarity}
            />
          </div>
        )}
        <div className={styles.trainControls}>
          <span>
            {/* [React] 조건 ? A : B: 무기가 없으면 뽑으라고 안내한다 */}
            {weapon === undefined
              ? '# 무기를 먼저 만드세요'
              : `${toCheckpointName(weapon)} · epoch ${weapon.level}/20`}
          </span>
          <ForgeTrainButton forge={forge} training={training} />
        </div>
      </div>

      <div className={styles.log}>
        <ForgeLogList logs={forge.logs} />
      </div>
    </div>
  )
}
