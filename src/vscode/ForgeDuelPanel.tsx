import type { DuelResult } from '../api/forge'
import { formatGold, type ForgeState } from '../domains/game/forge/useForge'
import { ForgeWeaponArt } from './ForgeWeaponArt'
import styles from './Forge.module.css'

const RESULT_LABEL: Record<DuelResult, string> = {
  WIN: '승',
  DRAW: '무',
  LOSE: '패',
}

type ForgeDuelPanelProps = {
  // ForgeScreen이 넘겨주는 대장간 데이터와 버튼 동작
  forge: ForgeState
}

// 결투 탭 (#207). 왼쪽: 대표 무기와 [결투하기] / 오른쪽: 최근 결투 목록.
// 지금은 더미(내 대표 무기와 같은 전투력)와만 겨룬다
export function ForgeDuelPanel({ forge }: ForgeDuelPanelProps) {
  const { profile, weapons, duels } = forge
  const representative = weapons.find((weapon) => weapon.representative)
  if (profile === undefined) {
    return null
  }

  return (
    <div className={styles.armory}>
      <section className={styles.detail}>
        {/* [React] 조건 ? A : B: 대표 무기가 있으면 그림, 없으면 안내 */}
        {representative === undefined ? (
          <p className={styles.message}>
            대장간 탭에서 대표 무기를 정하면 결투할 수 있습니다.
          </p>
        ) : (
          <>
            <div className={styles.bigArt}>
              <ForgeWeaponArt
                kind={representative.kind}
                level={representative.level}
                rarity={representative.rarity}
                animate
              />
            </div>
            <div className={styles.detailInfo}>
              <h2 className={styles.weaponName}>
                +{representative.level} {representative.name}
              </h2>
              <p className={styles.message}>
                전투력 {formatGold(representative.power)} · 전적{' '}
                {profile.duelWins}승 {profile.duelDraws}무 {profile.duelLosses}
                패
              </p>
              <p className={styles.message}>
                오늘 남은 결투 {profile.remainingDuels}번
              </p>
              <div className={styles.actions}>
                <button
                  type="button"
                  className={styles.primaryButton}
                  disabled={forge.isBusy || profile.remainingDuels === 0}
                  onClick={() => void forge.duel()}
                >
                  결투하기
                </button>
              </div>
            </div>
          </>
        )}
      </section>

      <section className={styles.inventory}>
        <div className={styles.inventoryHeader}>최근 결투</div>
        {/* [React] 조건 ? A : B: 결투 기록이 없으면 안내, 있으면 목록 */}
        {duels.length === 0 ? (
          <p className={styles.message}>아직 결투하지 않았습니다.</p>
        ) : (
          <ul className={styles.rows}>
            {/* [React] map: 결투 한 판마다 한 줄 (결과 · 내 무기 · 상대 · 보상) */}
            {duels.map((duel) => (
              <li key={duel.id} className={styles.row}>
                <b className={styles[duel.result]}>
                  {RESULT_LABEL[duel.result]}
                </b>
                <span className={styles.rowMain}>
                  +{duel.myWeapon.level} {duel.myWeapon.name} vs{' '}
                  {duel.dummy
                    ? `더미 (전투력 ${formatGold(duel.opponentPower)})`
                    : (duel.opponentNickname ?? '탈퇴한 회원')}
                </span>
                <span className={styles.rowSide}>
                  +{formatGold(duel.rewardGold)}G
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
