import { useState } from 'react'
import type { Stone } from '../api/game'
import {
  LOBBY_GAME,
  type OmokConnectedElsewhere,
} from '../domains/game/omokBattleStore'
import { UNKNOWN_NICKNAME } from '../domains/game/omokRecord'
import { isStreakShown } from '../domains/game/omokTier'
import type { OmokBattle } from '../domains/game/useOmokBattle'
import { OmokBoard } from './OmokBoard'
import { OmokFriendInvite } from './OmokFriendInvite'
import { OmokRankingPanel } from './OmokRankingPanel'
import { OmokRecordPanel } from './OmokRecordPanel'
import { OmokStreakBadge, OmokTierBadge } from './OmokTierBadge'
import styles from './OmokLobby.module.css'

const STONE_LABEL: Record<Stone, string> = { BLACK: '흑', WHITE: '백' }

// 내 전적 카드의 탭 (#203)
type RecordTab = 'record' | 'ranking'

const RECORD_TABS: { tab: RecordTab; label: string }[] = [
  { tab: 'record', label: '내 전적' },
  { tab: 'ranking', label: '랭킹' },
]

// 기다린 시간 "분:초". 예) 12초 → "00:12"
function toClockText(seconds: number) {
  const minutes = String(Math.floor(seconds / 60)).padStart(2, '0')
  return `${minutes}:${String(seconds % 60).padStart(2, '0')}`
}

// [React] props: 부모(OmokScreen)가 넘겨주는 값
type OmokLobbyProps = {
  // useOmokBattle이 돌려준 값 전체 (단계, 기다린 시간, 버튼 동작)
  omok: OmokBattle
}

// 오목 대전 처음 화면 (#183). 판이 없을 때와, 매칭 직후 판으로 넘어가기 전 잠깐 보인다.
// 위: 제목·안내 / 왼쪽: 빈 판 / 오른쪽: "대국" 카드 (대국 상대 찾기 → 상대를 찾는 중 → 상대를 찾았습니다),
// 그 아래 [내 전적 | 랭킹] 탭 카드 (#186, #203)
export function OmokLobby({ omok }: OmokLobbyProps) {
  return (
    <div className={styles.omokLobby}>
      <div className={styles.content}>
        <header className={styles.header}>
          <h1 className={styles.title}>오목 대전</h1>
          <p className={styles.description}>
            로그인한 사람끼리 실시간으로 둡니다. 먼저 들어온 사람이 흑입니다.
            친구를 초대하거나, 상대가 없으면 AI와 연습할 수 있습니다.
          </p>
        </header>
        <div className={styles.layout}>
          {/* 오른쪽 카드 뒤에서 보여 주기만 하는 빈 판. 둘 수 없다 (canPlace={false}) */}
          <div className={styles.board}>
            <OmokBoard
              game={LOBBY_GAME}
              showsMoveNumbers={false}
              onPlace={() => {}}
              canPlace={false}
            />
          </div>
          <div className={styles.side}>
            <section className={styles.card}>
              <h2 className={styles.cardTitle}>대국</h2>
              <MatchPanel omok={omok} />
            </section>
            <section className={`${styles.card} ${styles.recordCard}`}>
              <RecordTabs omok={omok} />
            </section>
          </div>
        </div>
      </div>
    </div>
  )
}

// 내 전적 카드 안. 위: [내 전적 | 랭킹] 탭 / 아래: 고른 탭의 내용
function RecordTabs({ omok }: OmokLobbyProps) {
  // [React] useState: 지금 고른 탭. 처음에는 내 전적. 바꾸면 아래 내용이 바뀐다
  const [selectedTab, setSelectedTab] = useState<RecordTab>('record')
  // 내 닉네임. 비로그인이거나 전적을 받기 전이면 undefined (탈퇴해서 null이 와도 undefined로 본다)
  const myNickname = omok.myRecord?.me.nickname ?? undefined

  return (
    <>
      <div className={styles.tabs} role="tablist">
        {/* [React] map: 탭 버튼 두 개. 고른 탭은 밑줄로 표시한다 */}
        {RECORD_TABS.map(({ tab, label }) => (
          <button
            key={tab}
            type="button"
            role="tab"
            aria-selected={selectedTab === tab}
            className={`${styles.tab} ${selectedTab === tab ? styles.selectedTab : ''}`}
            onClick={() => setSelectedTab(tab)}
          >
            {label}
          </button>
        ))}
      </div>
      {/* [React] 조건 ? A : B: 고른 탭의 내용만 그린다. 랭킹 탭은 열 때마다 새로 그려져서 최신 랭킹을 받는다.
          [React] key: 값이 바뀌면 React가 그 부품을 지우고 새로 만든다. 로그아웃하거나 다른 계정으로 바뀌면(내 닉네임이 바뀌면)
          이전 회원으로 받은 랭킹을 버리고 다시 받는다 */}
      {selectedTab === 'record' ? (
        <OmokRecordPanel myRecord={omok.myRecord} />
      ) : (
        <OmokRankingPanel key={myNickname ?? ''} myNickname={myNickname} />
      )}
    </>
  )
}

// 이 화면이 서버에 연결하지 않을 때의 안내 (#248)
const CONNECTED_ELSEWHERE_TEXT: Record<OmokConnectedElsewhere, string> = {
  tab: '다른 탭에서 오목을 사용 중입니다. 그 탭을 닫으면 여기서 둘 수 있습니다.',
  device:
    '다른 곳에서 접속해 연결이 끊겼습니다. 여기서 두려면 새로고침해 주세요.',
}

// "대국" 카드 안. 다른 곳에서 쓰는 중이면 → 상대를 찾았으면 → 찾는 중이면 → 친구의 답을 기다리면 → 아니면 [대국 상대 찾기] 순서로 고른다
function MatchPanel({ omok }: OmokLobbyProps) {
  // [React] useState: 친구 목록을 펼쳤는지. 초대가 거절되면 이 화면으로 돌아오므로 펼친 채로 두어 바로 다시 초대할 수 있다
  const [isFriendListOpen, setIsFriendListOpen] = useState(false)

  if (omok.connectedElsewhere !== undefined) {
    return (
      <p className={styles.caption} role="status">
        {CONNECTED_ELSEWHERE_TEXT[omok.connectedElsewhere]}
      </p>
    )
  }

  // 매칭 직후: 초록 상자 + 기다린 시간(멈춤) + 상대 닉네임
  if (omok.isMatchFoundShown) {
    const opponent =
      omok.myStone === undefined || omok.players === undefined
        ? undefined
        : omok.players[omok.myStone === 'BLACK' ? 'WHITE' : 'BLACK']
    return (
      <>
        <div className={`${styles.status} ${styles.found}`} role="status">
          <i className={`codicon codicon-pass-filled ${styles.foundIcon}`} />
          <div className={styles.statusText}>
            <strong>
              {omok.opponentFriendId === undefined
                ? '상대를 찾았습니다'
                : '친구 대국'}
            </strong>
            <span>곧 대국이 시작됩니다</span>
          </div>
          {/* [React] &&: 대전 찾기로 기다렸을 때만 기다린 시간을 보여 준다 */}
          {omok.opponentFriendId === undefined && (
            <span className={styles.clock}>
              {toClockText(omok.waitingSeconds)}
            </span>
          )}
        </div>
        {/* [React] &&: MATCHED에 상대 정보가 왔을 때만. 상대의 티어·점수·연승(3연승부터)과 내 색을 알려 준다 (#209) */}
        {opponent !== undefined && omok.myStone !== undefined && (
          <p className={`${styles.caption} ${styles.opponent}`}>
            상대: {opponent.nickname ?? UNKNOWN_NICKNAME}
            <OmokTierBadge tier={opponent.tier} />
            {opponent.score}점
            {isStreakShown(opponent.winStreak) && (
              <OmokStreakBadge winStreak={opponent.winStreak} />
            )}
            · 나는 {STONE_LABEL[omok.myStone]}
          </p>
        )}
      </>
    )
  }

  // 찾는 중: 파란 상자 + 1초씩 올라가는 시간 + [매칭 취소]
  if (omok.phase === 'waiting') {
    return (
      <>
        <div className={`${styles.status} ${styles.searching}`} role="status">
          {/* 흑돌·백돌이 서로 자리를 바꾸며 도는 표시 (CSS 애니메이션) */}
          <span className={styles.searchingStones}>
            <span className={styles.blackStone} />
            <span className={styles.whiteStone} />
          </span>
          <div className={styles.statusText}>
            <strong>
              상대를 찾는 중
              {/* 점 세 개가 하나씩 나타나기를 되풀이한다 (CSS 애니메이션) */}
              <span className={styles.dots}>
                <span>.</span>
                <span>.</span>
                <span>.</span>
              </span>
            </strong>
            <span>잠시만 기다려 주세요</span>
          </div>
          <span className={styles.clock}>
            {toClockText(omok.waitingSeconds)}
          </span>
        </div>
        <button
          type="button"
          className={styles.cancelButton}
          onClick={omok.cancelMatch}
        >
          매칭 취소
        </button>
      </>
    )
  }

  // 친구를 초대한 뒤: 초대가 사라질 때까지 남은 시간 + [초대 취소]
  if (omok.phase === 'inviting') {
    return (
      <>
        <div className={`${styles.status} ${styles.searching}`} role="status">
          <div className={styles.statusText}>
            <strong>
              {/* 서버가 초대를 전하기 전 잠깐은 친구 이름과 남은 시간이 없다 */}
              {omok.sentInvite === undefined
                ? '초대를 보내는 중'
                : `${omok.sentInvite.friendNickname} 님을 초대했습니다`}
            </strong>
            <span>수락하면 바로 대국이 시작됩니다</span>
          </div>
          {omok.inviteRemainingSeconds !== undefined && (
            <span className={styles.clock}>
              {toClockText(omok.inviteRemainingSeconds)}
            </span>
          )}
        </div>
        <button
          type="button"
          className={styles.cancelButton}
          onClick={omok.cancelInvite}
        >
          초대 취소
        </button>
      </>
    )
  }

  // 기본: 큰 파란 버튼 [대국 상대 찾기] / 그 아래 [AI 대전(연습)] / 로그인했으면 [친구와 두기]
  return (
    <>
      <button
        type="button"
        className={styles.findButton}
        onClick={omok.findMatch}
      >
        <span className={styles.stonesIcon}>
          <span className={styles.blackStone} />
          <span className={styles.whiteStone} />
        </span>
        대국 상대 찾기
      </button>
      <p className={styles.caption}>
        버튼을 누르면 바로 상대를 찾기 시작합니다.
      </p>
      {/* [React] onClick: 누르면 서버에 AI 대전을 요청한다. 판이 오면 OmokScreen이 이 화면 대신 판을 그린다 */}
      <button
        type="button"
        className={styles.subButton}
        onClick={omok.startAiGame}
      >
        AI 대전(연습)
      </button>
      <p className={styles.aiCaption}>
        기다리지 않고 바로 둡니다. 점수와 전적에 남지 않습니다.
      </p>
      {/* [React] &&: 서버 에러나 연결 실패가 있을 때만 */}
      {omok.errorMessage !== '' && (
        <p className={styles.errorMessage}>{omok.errorMessage}</p>
      )}
      {/* [React] &&: 내 전적을 받았으면 로그인한 것이다. 비로그인이면 친구 목록을 요청하지 않는다 */}
      {omok.myRecord !== undefined && (
        <>
          <button
            type="button"
            className={styles.subButton}
            aria-expanded={isFriendListOpen}
            onClick={() => setIsFriendListOpen(!isFriendListOpen)}
          >
            친구와 두기{' '}
            {/* [React] 조건 ? A : B: 펼치면 위 화살표, 접으면 아래 화살표 */}
            <i
              className={`codicon ${isFriendListOpen ? 'codicon-chevron-up' : 'codicon-chevron-down'}`}
            />
          </button>
          {/* 펼칠 때마다 새로 그려져서 친구 목록과 상대 전적을 새로 받는다 */}
          {isFriendListOpen && (
            <OmokFriendInvite onInvite={omok.inviteFriend} />
          )}
        </>
      )}
    </>
  )
}
