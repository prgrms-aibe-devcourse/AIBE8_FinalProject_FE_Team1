import type { ForgeCatalog } from '../api/forge'
import {
  formatGold,
  formatPowerBonus,
  useForge,
} from '../domains/game/forge/useForge'
import { ForgeCheckpointsCell, ForgeSampleCell } from './ForgeCheckpointCells'
import { ForgeCoverageCell } from './ForgeCoverageCell'
import { ForgeEvaluateCell } from './ForgeEvaluateCell'
import { ForgeLeaderboardCell } from './ForgeLeaderboardCell'
import { ForgeTrainCell } from './ForgeTrainCell'
import { ForgeWindowPanel } from './ForgeWindowPanel'
import { Code, NotebookCell, NotebookMarkdown } from './NotebookCell'
import styles from './ForgeNotebook.module.css'

// 사용법 셀의 줄들. 주석만 있는 코드 셀이라 노트북 모양은 그대로이고, 게임 용어를 한국어로 풀어 준다.
// 규칙의 숫자(무기고 크기 등)는 서버 규칙표(catalog)에서 가져온다
function toHelpLines(catalog: ForgeCatalog) {
  const { weaponLimit, powerBonusPerMastery } = catalog
  const mastery = formatPowerBonus(powerBonusPerMastery, catalog)
  return [
    '# ── 사용법 (#212) ───────────────────────────────',
    '# checkpoint = 무기   epoch = 강화 단계(+N)   score = 전투력   cr = 골드',
    '# channel = 희귀도 (common 일반 · rare 희귀 · epic 에픽 · legendary 레전더리 · special 특별)',
    '#',
    '# 1. gpu.sync()        ▷ 누르면 하루 한 번 크레딧(출석 골드)',
    `# 2. new_checkpoint()  새 무기 만들기. 무기고는 ${weaponLimit}자루까지`,
    '#    Delete            팔기. 언제든 팔 수 있다 (+2부터, 에픽 이상은 두 번 눌러 확정)',
    '#    default           *를 누르면 대표 무기 (결투·랭킹에 나간다)',
    '#    lock              자물쇠를 누르면 잠긴다. 잠근 무기는 팔 수 없다. +20이 되면 저절로 잠긴다',
    '# 3. Train 1 epoch     강화. success 성공 · jump 두 단계 성공 · no change 유지 · down 하락 · crashed 파괴',
    '#    Upgrade to v2     +20에서 각성 (다음 희귀도로)',
    `#    일반 무기 첫 +20  종류마다 계정 전투력 +${mastery} (팔아도 남는다)`,
    '# 4. evaluate()        대표 무기로 AI나 친구와 결투, 이기면 크레딧',
    '# 5. leaderboard()     랭킹   6. plot_coverage()  도감 (여러 무기의 모습 모으기)',
  ]
}

type ForgeScreenProps = {
  // 작은 창 안이면 true, 웹 페이지 탭이면 false
  isInWindow: boolean
}

// 천년의 대장간 화면 (#207 → #212 노트북 위장). 웹 페이지 탭과 작은 창에 들어간다 (GameScreen).
// 오목을 그래프 판으로 가린 것처럼, 에디터 탭에 Jupyter 노트북이 열린 것처럼 보이게 한다.
// 위: 노트북 도구 막대(크레딧·커널) / 아래: 셀을 위에서 아래로
//   출석 → 무기고 표(만들기·팔기) → 고른 무기 그림 → 강화·각성 → 결투 → 랭킹 → 도감
// 작은 창에서는 셀 대신 한 화면에 담기는 간단한 화면을 보여 준다 (#252)
export function ForgeScreen({ isInWindow }: ForgeScreenProps) {
  const forge = useForge()

  // [React] 조건에 따라 다른 화면을 돌려준다: 받는 중 / 비로그인 / 실패면 커널 상태 한 줄만
  if (forge.status === 'loading') {
    return <p className={styles.center}>Connecting to kernel…</p>
  }
  if (forge.status === 'needsLogin') {
    return (
      <p className={styles.center}>
        Kernel not available. 로그인하면 대장간에 들어갈 수 있습니다.
      </p>
    )
  }
  if (
    forge.status === 'failed' ||
    forge.profile === undefined ||
    forge.catalog === undefined
  ) {
    return <p className={styles.centerError}>{forge.errorMessage}</p>
  }

  if (isInWindow) {
    return <ForgeWindowPanel forge={forge} />
  }

  const { profile, catalog } = forge

  return (
    <div className={styles.notebook}>
      <div className={styles.toolbar}>
        <span>
          <i className="codicon codicon-add" /> Code
        </span>
        <span>
          <i className="codicon codicon-add" /> Markdown
        </span>
        <span>
          <i className="codicon codicon-run-all" /> Run All
        </span>
        <span className={styles.grow} />
        <span className={styles.credits}>{formatGold(profile.gold)} cr</span>
        {/* 서버에 보내는 동안 커널 점이 노랗게 깜빡인다 */}
        <span className={`${styles.kernel} ${forge.isBusy ? styles.busy : ''}`}>
          <i /> forge (Python 3.12)
        </span>
      </div>

      <div className={styles.cells}>
        <NotebookMarkdown>
          <h1 className={styles.title}>Checkpoint tuning</h1>
          <p className={styles.description}>
            {profile.nickname ?? 'anonymous'}의 실험 노트. 체크포인트 하나를
            골라 epoch를 끝까지 올린다.
          </p>
        </NotebookMarkdown>

        {/* 사용법: 주석만 있는 코드 셀 (실행 번호 없음) */}
        <NotebookCell
          source={toHelpLines(catalog).map((line) => (
            <Code key={line} tone="cm">
              {line}
              {'\n'}
            </Code>
          ))}
        />

        {/* 출석: ▷를 누르면 하루 한 번 크레딧을 받는다 */}
        <NotebookCell
          count={profile.attendedToday ? 1 : undefined}
          onRun={profile.attendedToday ? undefined : () => void forge.attend()}
          source={
            <>
              <Code tone="var">credits</Code> = <Code tone="var">gpu</Code>.
              <Code tone="fn">sync</Code>(){'   '}
              <Code tone="cm"># 출석: ▷ 누르면 하루 한 번 크레딧(골드)</Code>
            </>
          }
        >
          {/* [React] 조건 ? A : B: 오늘 받았으면 연속 일수, 아니면 실행 안내 */}
          {profile.attendedToday ? (
            <span className={styles.gold}>
              synced today · streak {profile.attendanceStreak}d
            </span>
          ) : (
            <button
              type="button"
              className={styles.syncButton}
              disabled={forge.isBusy}
              onClick={() => void forge.attend()}
            >
              <i className="codicon codicon-sync" /> Run sync
            </button>
          )}
        </NotebookCell>

        <ForgeCheckpointsCell forge={forge} />
        <ForgeSampleCell forge={forge} />
        <ForgeTrainCell forge={forge} />
        <ForgeEvaluateCell forge={forge} />
        <ForgeLeaderboardCell />
        <ForgeCoverageCell />
      </div>
    </div>
  )
}
