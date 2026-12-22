import { useState, type FormEvent } from 'react'
import { toRecordText } from '../domains/game/omokRecord'
import { isStreakShown } from '../domains/game/omokTier'
import { useOmokRanking } from '../domains/game/useOmokRanking'
import { OmokStreakBadge, OmokTierBadge } from './OmokTierBadge'
import styles from './OmokRankingPanel.module.css'

// [React] props: 부모(OmokLobby)가 넘겨주는 값
type OmokRankingPanelProps = {
  // 내 닉네임. 랭킹에서 내 줄을 강조한다. 비로그인이거나 전적을 받기 전이면 undefined
  myNickname: string | undefined
}

// 처음 화면(OmokLobby) "내 전적" 카드의 랭킹 탭 (#203).
// 위: 닉네임 검색 / 아래: 순위 · 닉네임 · 티어 · 연승 · 점수 · 승률 한 줄씩 (점수 순, #209), 다음 쪽이 있으면 [더 보기]
// 이 탭을 열 때마다 새로 그려지므로(OmokLobby가 탭을 바꾸면 이 부품을 지웠다 다시 만든다) 열 때마다 최신 랭킹을 받는다
export function OmokRankingPanel({ myNickname }: OmokRankingPanelProps) {
  const ranking = useOmokRanking()
  // [React] useState: 검색창에 지금 쓰고 있는 글자. [찾기]를 누르기 전까지는 목록에 쓰이지 않는다
  const [input, setInput] = useState('')

  // [React] 이벤트 함수: 검색창에서 Enter를 누르거나 [찾기]를 누르면 실행된다.
  // preventDefault: form 기본 동작(페이지 새로고침)을 막는다
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    ranking.search(input)
  }

  return (
    <>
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
        <button type="submit" className={styles.searchButton}>
          찾기
        </button>
      </form>
      <RankingList ranking={ranking} myNickname={myNickname} />
    </>
  )
}

type RankingListProps = {
  ranking: ReturnType<typeof useOmokRanking>
  myNickname: string | undefined
}

// 검색창 아래. 받는 중 / 비로그인 / 실패 / 0명 / 목록 순서로 고른다
function RankingList({ ranking, myNickname }: RankingListProps) {
  if (ranking.status === 'loading') {
    return <p className={styles.message}>랭킹을 불러오는 중입니다.</p>
  }
  if (ranking.status === 'needsLogin') {
    return <p className={styles.message}>로그인하면 랭킹이 보입니다.</p>
  }
  if (ranking.status === 'failed') {
    return <p className={styles.error}>{ranking.errorMessage}</p>
  }
  // 받았는데 0명: 검색어가 있으면 맞는 닉네임이 없는 것, 없으면 아직 아무도 두지 않은 것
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
      <ol className={styles.rankers}>
        {/* [React] map: 한 사람씩 "1  닉네임 (불꽃)3 [Junior]  1040점  75%". key는 순위 (한 목록 안에서 겹치지 않는다).
            내 닉네임과 같은 줄은 배경색으로 강조한다. 전적(3승 1패)은 점수에 마우스를 올리면 보인다 */}
        {ranking.rankers.map((ranker) => (
          <li
            key={ranker.rank}
            className={`${styles.ranker} ${ranker.nickname === myNickname ? styles.me : ''}`}
          >
            <span className={styles.rank}>{ranker.rank}</span>
            {/* 닉네임 칸이 남는 너비를 다 차지해서, 오른쪽 티어·점수·승률은 줄마다 같은 자리에 선다 */}
            <span className={styles.nickname}>
              <span className={styles.nicknameText}>{ranker.nickname}</span>
              {/* [React] &&: 3연승 이상일 때만 닉네임 뒤에 불꽃을 보여 준다 */}
              {isStreakShown(ranker.winStreak) && (
                <OmokStreakBadge winStreak={ranker.winStreak} />
              )}
            </span>
            {/* 티어 칸 너비를 맞춰 칭호 길이가 달라도 점수 칸이 같은 자리에 선다 */}
            <span className={styles.tier}>
              <OmokTierBadge tier={ranker.tier} />
            </span>
            <span className={styles.score} title={toRecordText(ranker)}>
              {ranker.score}점
            </span>
            <span className={styles.winRate}>{ranker.winRate}%</span>
          </li>
        ))}
      </ol>
      {/* [React] &&: 다음 쪽이 있을 때만. 받는 동안은 버튼을 막는다 */}
      {ranking.hasNext && (
        <button
          type="button"
          className={styles.moreButton}
          onClick={ranking.loadMore}
          disabled={ranking.isLoadingMore}
        >
          {ranking.isLoadingMore ? '불러오는 중…' : '더 보기'}
        </button>
      )}
    </>
  )
}
