import type { Stone } from '../api/game'
import { LOBBY_GAME } from '../domains/game/omokBattleStore'
import { UNKNOWN_NICKNAME } from '../domains/game/omokRecord'
import type { OmokBattle } from '../domains/game/useOmokBattle'
import { OmokBoard } from './OmokBoard'
import { OmokRecordPanel } from './OmokRecordPanel'
import styles from './OmokLobby.module.css'

const STONE_LABEL: Record<Stone, string> = { BLACK: '흑', WHITE: '백' }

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
// 위: 제목·안내 / 왼쪽: 빈 판 / 오른쪽: "대국" 카드 (대국 상대 찾기 → 상대를 찾는 중 → 상대를 찾았습니다), 그 아래 내 전적 카드 (#186)
export function OmokLobby({ omok }: OmokLobbyProps) {
  return (
    <div className={styles.omokLobby}>
      <div className={styles.content}>
        <header className={styles.header}>
          <h1 className={styles.title}>오목 대전</h1>
          <p className={styles.description}>
            로그인한 사람끼리 실시간으로 둡니다. 먼저 들어온 사람이 흑입니다.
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
              <OmokRecordPanel myRecord={omok.myRecord} />
            </section>
          </div>
        </div>
      </div>
    </div>
  )
}

// "대국" 카드 안. 상대를 찾았으면 → 찾는 중이면 → 아니면 [대국 상대 찾기] 순서로 고른다
function MatchPanel({ omok }: OmokLobbyProps) {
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
            <strong>상대를 찾았습니다</strong>
            <span>곧 대국이 시작됩니다</span>
          </div>
          <span className={styles.clock}>
            {toClockText(omok.waitingSeconds)}
          </span>
        </div>
        {/* [React] &&: MATCHED에 상대 정보가 왔을 때만. 내 색도 함께 알려 준다 */}
        {opponent !== undefined && omok.myStone !== undefined && (
          <p className={styles.caption}>
            상대: {opponent.nickname ?? UNKNOWN_NICKNAME} · 나는{' '}
            {STONE_LABEL[omok.myStone]}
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

  // 기본: 큰 파란 버튼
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
      {/* [React] &&: 서버 에러나 연결 실패가 있을 때만 */}
      {omok.errorMessage !== '' && (
        <p className={styles.errorMessage}>{omok.errorMessage}</p>
      )}
      {/* 새로고침해서 판을 잃었는데 서버에 대국이 남아 있으면, 기권으로 끝내고 새로 찾을 수 있게 한다 */}
      {omok.isStuckInOtherGame && (
        <button
          type="button"
          className={styles.resignLostButton}
          onClick={omok.resignLostGame}
        >
          진행 중인 대국 기권하기
        </button>
      )}
    </>
  )
}
