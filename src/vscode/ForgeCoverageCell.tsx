import { useState } from 'react'
import { TYPES, WEAPONS } from '../domains/game/forge/roster'
import {
  toCollectionKey,
  useForgeCollection,
} from '../domains/game/forge/useForgeCollection'
import { ForgeWeaponArt } from './ForgeWeaponArt'
import { Code, NotebookCell } from './NotebookCell'
import styles from './ForgeNotebook.module.css'

// 모습 5가지를 대표하는 단계 (+1, +6, +11, +16, +20)
const FORM_LEVELS = [1, 6, 11, 16, 20]

// 도감 셀 (#212): plot_coverage(). 노트북의 긴 출력처럼 처음에는 접혀 있고, 펼치면 받는다.
// 펼치면 종류(검·도끼…)마다 한 묶음, 무기 한 줄에 모습 5칸. 아직 모르는 칸은 그림자
export function ForgeCoverageCell() {
  // [React] useState: 출력을 펼쳤는지. 처음에는 접혀 있어 61×5 그림을 그리지 않는다
  const [isOpen, setIsOpen] = useState(false)

  return (
    <NotebookCell
      count={isOpen ? 7 : undefined}
      onRun={isOpen ? undefined : () => setIsOpen(true)}
      source={
        <>
          <Code tone="fn">plot_coverage</Code>(<Code tone="var">ckpts</Code>.
          <Code tone="var">all</Code>){'   '}
          <Code tone="cm"># 도감: 모은 무기 모습 (▷ 누르면 펼친다)</Code>
        </>
      }
    >
      {/* [React] 조건 ? A : B: 펼쳤으면 도감, 아니면 VSCode처럼 "출력 숨김" 한 줄 */}
      {isOpen ? (
        <CoverageOutput />
      ) : (
        <button
          type="button"
          className={styles.collapsed}
          onClick={() => setIsOpen(true)}
        >
          <i className="codicon codicon-ellipsis" /> Output hidden · click to
          run
        </button>
      )}
    </NotebookCell>
  )
}

// 펼친 도감. 이 부품이 처음 그려질 때(펼칠 때) 서버에서 모은 칸을 받는다
function CoverageOutput() {
  const collection = useForgeCollection()

  if (collection.isLoading) {
    return <p className={styles.dim}>running…</p>
  }
  if (collection.errorMessage !== undefined) {
    return <p className={styles.bad}>RuntimeError: {collection.errorMessage}</p>
  }

  return (
    <div>
      <p className={styles.dim}>
        coverage {collection.discovered.size} / {collection.total}
      </p>
      {/* [React] map: 무기 종류마다 그래프 묶음(subplot) 하나 */}
      {TYPES.map(([type]) => (
        <div key={type}>
          <p className={styles.subplotTitle}>{type.toLowerCase()}</p>
          {/* [React] map: 무기 하나마다 한 줄, 줄 안에서 다시 map으로 모습 5칸 */}
          {WEAPONS.filter((weapon) => weapon.type === type).map((weapon) => (
            <div key={weapon.code} className={styles.coverageRow}>
              {FORM_LEVELS.map((level, tier) => {
                const isFound = collection.discovered.has(
                  toCollectionKey(weapon.code, tier),
                )
                return (
                  <figure
                    key={level}
                    className={styles.coverageCell}
                    // 모은 칸은 마우스를 올리면 모습 이름(한국어)이 보인다
                    title={isFound ? weapon.forms[tier] : undefined}
                  >
                    <ForgeWeaponArt
                      kind={weapon.code}
                      level={level}
                      rarity={weapon.rarity}
                      silhouette={!isFound}
                    />
                    <figcaption>
                      {weapon.code.toLowerCase()}@{level}
                    </figcaption>
                  </figure>
                )
              })}
            </div>
          ))}
        </div>
      ))}
    </div>
  )
}
