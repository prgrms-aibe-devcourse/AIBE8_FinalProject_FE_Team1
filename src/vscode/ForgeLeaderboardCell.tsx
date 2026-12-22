import { useState, type FormEvent } from 'react'
import { formatGold } from '../domains/game/forge/useForge'
import { useForgeRanking } from '../domains/game/forge/useForgeRanking'
import { toCheckpointName } from './forgeNotebookText'
import { Code, NotebookCell } from './NotebookCell'
import styles from './ForgeNotebook.module.css'

// 랭킹 셀 (#212): leaderboard(name=...). 한 사람당 대표 무기 하나, 전투력(score) 순으로 20명씩.
// 검색창은 노트북 위젯 입력칸처럼, 결과는 DataFrame 표처럼 보인다
export function ForgeLeaderboardCell() {
  const ranking = useForgeRanking()
  // [React] useState: 검색창에 쓰고 있는 글자. Enter나 [Search]를 누르기 전까지는 목록에 쓰이지 않는다
  const [input, setInput] = useState('')

  // [React] 이벤트 함수: Enter나 [Search]를 누르면 그 글자로 1쪽부터 다시 받는다.
  // preventDefault: form 기본 동작(페이지 새로고침)을 막는다
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    ranking.search(input)
  }

  return (
    <NotebookCell
      count={6}
      source={
        <>
          <Code tone="fn">leaderboard</Code>(<Code tone="var">name</Code>=
          <Code tone="str">'{ranking.nickname}'</Code>){'   '}
          <Code tone="cm"># 랭킹: 대표 무기 전투력 순. 닉네임으로 찾기</Code>
        </>
      }
    >
      <form className={styles.searchForm} onSubmit={handleSubmit}>
        <input
          className={styles.searchInput}
          type="search"
          placeholder="name"
          aria-label="닉네임 검색"
          value={input}
          // [React] onChange: 글자를 칠 때마다 input state를 바꾼다
          onChange={(event) => setInput(event.target.value)}
        />
        <button type="submit" className={styles.smallButton}>
          Search
        </button>
      </form>
      <LeaderboardTable ranking={ranking} />
    </NotebookCell>
  )
}

type LeaderboardTableProps = {
  ranking: ReturnType<typeof useForgeRanking>
}

// 검색창 아래. 받는 중 / 실패 / 0명 / 표 순서로 고른다
function LeaderboardTable({ ranking }: LeaderboardTableProps) {
  if (ranking.status === 'loading') {
    return <p className={styles.dim}>running…</p>
  }
  if (ranking.status === 'needsLogin' || ranking.status === 'failed') {
    return <p className={styles.bad}>RuntimeError: {ranking.errorMessage}</p>
  }
  if (ranking.rankers.length === 0) {
    return (
      <p className={styles.dim}>
        Empty DataFrame{'   '}
        <span className={styles.note}>
          #{' '}
          {ranking.nickname === ''
            ? '아직 랭킹에 오른 사람이 없습니다'
            : `'${ranking.nickname}'이(가) 들어간 닉네임이 없습니다`}
        </span>
      </p>
    )
  }

  return (
    <>
      <div className={styles.tableScroll}>
        <table className={styles.dataFrame}>
          <thead>
            <tr>
              <th>rank</th>
              <th>user</th>
              <th>checkpoint</th>
              <th>epoch</th>
              <th>score</th>
            </tr>
          </thead>
          <tbody>
            {/* [React] map: 한 사람씩 한 줄. key는 순위 (한 목록 안에서 겹치지 않는다) */}
            {ranking.rankers.map((ranker) => (
              <tr key={ranker.rank}>
                <td className={styles.index}>{ranker.rank}</td>
                <td>{ranker.nickname}</td>
                <td>
                  {toCheckpointName(ranker)}{' '}
                  <span
                    className={`${styles.channel} ${styles[ranker.rarity]}`}
                  >
                    {ranker.rarity.toLowerCase()}
                  </span>
                </td>
                <td>{ranker.level}</td>
                <td>{formatGold(ranker.power)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {/* [React] &&: 다음 쪽이 있을 때만. 받는 동안은 버튼을 막는다 */}
      {ranking.hasNext && (
        <button
          type="button"
          className={styles.smallButton}
          onClick={ranking.loadMore}
          disabled={ranking.isLoadingMore}
        >
          {ranking.isLoadingMore ? 'loading…' : 'show 20 more rows'}
        </button>
      )}
    </>
  )
}
