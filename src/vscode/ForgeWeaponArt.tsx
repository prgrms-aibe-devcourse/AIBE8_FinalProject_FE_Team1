import type { CSSProperties } from 'react'
import { RARITIES, type Rarity } from '../domains/game/forge/roster'
import { weaponSvg } from '../domains/game/forge/weaponArt'
import styles from './ForgeWeaponArt.module.css'

type ForgeWeaponArtProps = {
  // 무기 종류 code (서버 kind = roster.ts code)
  kind: string
  // 강화 단계. 5단계마다 모습이 바뀐다
  level: number
  // 테두리 색을 정하는 희귀도
  rarity: Rarity
  // 기운이 일렁이고 무기가 떠다니게 할지 (큰 그림만 켠다. 작은 칸이 많으면 무거워서)
  animate?: boolean
  // 아직 모르는 무기: 검은 그림자만 (도감)
  silhouette?: boolean
}

// 무기 그림 한 장 (#207). 무기고 칸, 큰 그림, 결투, 랭킹, 도감이 같이 쓴다.
// 그림은 weaponArt.ts가 만든 SVG 글자라 innerHTML로 넣는다 (밖에서 받은 글자가 아니라 우리 코드가 만든 그림이다)
export function ForgeWeaponArt({
  kind,
  level,
  rarity,
  animate = false,
  silhouette = false,
}: ForgeWeaponArtProps) {
  const svg = weaponSvg(kind, level, { animate, silhouette })
  return (
    <div
      className={styles.frame}
      // [React] style에 CSS 변수를 넘긴다. 테두리 색이 희귀도마다 다르다 (모르는 무기는 회색)
      style={
        {
          '--rarity-color': silhouette ? '#3a3f4b' : RARITIES[rarity].color,
        } as CSSProperties
      }
    >
      {/* [React] 그림이 없는 무기(서버가 아직 옛 구성이라 roster에 없는 code)면 이름표만 */}
      {svg === '' ? (
        <span className={styles.missing}>{kind}</span>
      ) : (
        // [React] dangerouslySetInnerHTML: 글자로 된 SVG를 그대로 그린다
        <div className={styles.svg} dangerouslySetInnerHTML={{ __html: svg }} />
      )}
    </div>
  )
}
