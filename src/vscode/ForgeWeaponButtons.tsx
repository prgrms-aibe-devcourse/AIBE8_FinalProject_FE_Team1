import type { ForgeWeapon } from '../api/forge'
import { formatGold, type ForgeState } from '../domains/game/forge/useForge'
import type { ForgeSell } from './useForgeSell'
import styles from './ForgeNotebook.module.css'

// 탭의 무기고 표와 작은 창이 같이 쓰는 버튼들 (#252)

type NewWeaponButtonProps = {
  forge: ForgeState
  // useForgeSell이 돌려준 값. 판 금액이 이 버튼 옆으로 떠오른다
  soldPop: ForgeSell['soldPop']
}

// 무기 만들기 버튼. 무기고가 가득 차면 눌리지 않는다
export function NewWeaponButton({ forge, soldPop }: NewWeaponButtonProps) {
  const { weapons, catalog } = forge
  const isFull = weapons.length >= (catalog?.weaponLimit ?? 0)
  return (
    <button
      type="button"
      className={styles.smallButton}
      disabled={forge.isBusy || isFull}
      onClick={() => void forge.forge()}
    >
      <i className="codicon codicon-add" /> new_checkpoint()
      <small>{formatGold(catalog?.forgeCost ?? 0)} cr</small>
      {/* [React] key가 바뀔 때마다 새 글자로 다시 그려져서 떠오르는 움직임이 처음부터 재생된다 */}
      {soldPop !== undefined && (
        <span key={soldPop.id} className={styles.soldPop}>
          {soldPop.text}
        </span>
      )}
    </button>
  )
}

type SellButtonProps = {
  forge: ForgeState
  weapon: ForgeWeapon
  selling: ForgeSell
}

// 팔기 버튼. 귀한 무기는 한 번 누르면 "Confirm"으로 바뀌고 한 번 더 눌러야 팔린다
export function SellButton({ forge, weapon, selling }: SellButtonProps) {
  return (
    <button
      type="button"
      className={`${styles.rowDelete} ${selling.sellArmedId === weapon.id ? styles.armed : ''}`}
      // 잠근 무기는 팔기 버튼이 눌리지 않는다
      disabled={forge.isBusy || weapon.locked}
      title={weapon.locked ? '잠근 무기는 팔 수 없다' : undefined}
      onClick={(event) => {
        event.stopPropagation()
        void selling.sell(weapon)
      }}
    >
      <i className="codicon codicon-trash" />
      {/* [React] 조건 ? A : B: 한 번 누른 줄이면 확인 글자 */}
      {selling.sellArmedId === weapon.id ? 'Confirm' : 'Delete'}
      <small>+{formatGold(weapon.sellPrice)} cr</small>
    </button>
  )
}
