import { useState, type FormEvent } from 'react'
import { formatGold } from '../domains/game/forge/useForge'
import { useForgeRanking } from '../domains/game/forge/useForgeRanking'
import { ForgeWeaponArt } from './ForgeWeaponArt'
import styles from './Forge.module.css'

// 랭킹 탭 (#207). 위: 닉네임 검색 / 아래: 순위 · 대표 무기 그림 · 닉네임 · 무기 이름 · 전투력, 다음 쪽이 있으면 [더 보기].
// 탭을 열 때마다 새로 그려지므로(ForgeScreen이 탭을 바꾸면 지웠다 다시 만든다) 열 때마다 최신 랭킹을 받는다
export function ForgeRankingPanel() {
  const ranking = useForgeRanking()
  // [React] useState: 검색창에 쓰고 있는 글자. [찾기]를 누르기 전까지는 목록에 쓰이지 않는다
  const [input, setInput] = useState('')

  // [React] 이벤트 함수: Enter나 [찾기]를 누르면 그 글자로 1쪽부터 다시 받는다.
  // preventDefault: form 기본 동작(페이지 새로고침)을 막는다
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    ranking.search(input)
  }

  return (
    <section className={styles.panel}>
      <form className={styles.searchForm} onSubmit={handleSubmit}>
        <input
          className={styles.searchInput}
          type="search"
          placeholder="닉네임 검색"
          aria-label="닉네임 검색"
          value={input}
          // [React] onChange: 글자를 칠 때마다 input state를 바꾼다
          onChange={(event) => setInput(event.target.value)}
        />
        <button type="submit" className={styles.button}>
          찾기
        </button>
      </form>
      <RankingList ranking={ranking} />
    </section>
  )
}

type RankingListProps = {
  ranking: ReturnType<typeof useForgeRanking>
}

// 검색창 아래. 받는 중 / 실패 / 0명 / 목록 순서로 고른다
function RankingList({ ranking }: RankingListProps) {
  if (ranking.status === 'loading') {
    return <p className={styles.message}>랭킹을 불러오는 중입니다.</p>
  }
  if (ranking.status === 'needsLogin' || ranking.status === 'failed') {
    return <p className={styles.bad}>{ranking.errorMessage}</p>
  }
  if (ranking.rankers.length === 0) {
    return (
      <p className={styles.message}>
        {ranking.nickname === ''
          ? '아직 랭킹에 오른 사람이 없습니다.'
          : `'${ranking.nickname}'이(가) 들어간 닉네임이 랭킹에 없습니다.`}
      </p>
    )
  }

  return (
    <>
      <ol className={styles.rows}>
        {/* [React] map: 한 사람씩 한 줄. key는 순위 (한 목록 안에서 겹치지 않는다) */}
        {ranking.rankers.map((ranker) => (
          <li key={ranker.rank} className={styles.row}>
            <b className={styles.rank}>{ranker.rank}</b>
            <span className={styles.thumb}>
              <ForgeWeaponArt
                kind={ranker.kind}
                level={ranker.level}
                rarity={ranker.rarity}
              />
            </span>
            <span className={styles.rowMain}>
              <b>{ranker.nickname}</b>
              <br />+{ranker.level} {ranker.name}
            </span>
            <span className={styles.rowSide}>
              전투력 {formatGold(ranker.power)}
            </span>
          </li>
        ))}
      </ol>
      {/* [React] &&: 다음 쪽이 있을 때만. 받는 동안은 버튼을 막는다 */}
      {ranking.hasNext && (
        <button
          type="button"
          className={styles.button}
          onClick={ranking.loadMore}
          disabled={ranking.isLoadingMore}
        >
          {ranking.isLoadingMore ? '불러오는 중…' : '더 보기'}
        </button>
      )}
    </>
  )
}
