import type { ArcadeRecord } from '../api/arcade'
import { isPerfect, toElapsedText } from '../domains/game/arcade/arcadeRecord'
import type {
  ArcadeRecordStatus,
  ArcadeSaveResult,
} from '../domains/game/arcade/useArcadeRecords'
import styles from './ArcadeRecordCard.module.css'

// [React] props: 부모(QuizScreen · MinesweeperScreen)가 넘겨주는 값
type ArcadeRecordCardProps = {
  status: ArcadeRecordStatus
  // 이 게임의 내 기록. 받기 전이면 undefined
  record: ArcadeRecord | undefined
  // 점수 단위. 예) "문제", "칸"
  scoreUnit: string
  // 방금 끝낸 판을 남긴 결과. 끝난 판이 없으면 undefined
  saveResult: ArcadeSaveResult | undefined
}

// 방금 끝낸 판을 남긴 결과 한 줄
function toSaveText(saveResult: ArcadeSaveResult) {
  if (saveResult.type === 'saved') {
    return saveResult.newBest ? '최고 기록을 바꿨습니다!' : '기록에 남겼습니다.'
  }
  if (saveResult.type === 'needsLogin') {
    return '로그인하면 기록이 남습니다.'
  }
  return saveResult.message
}

// 미니게임 오른쪽의 "내 기록" 카드. 랭킹 없이 내 최고 기록과 끝낸 판 수만 보여 준다
export function ArcadeRecordCard({
  status,
  record,
  scoreUnit,
  saveResult,
}: ArcadeRecordCardProps) {
  return (
    <section className={styles.card}>
      <h2 className={styles.title}>내 기록</h2>
      {/* [React] 조건 && 화면: 방금 끝낸 판이 있을 때만 남긴 결과 한 줄을 보여 준다 */}
      {saveResult !== undefined && (
        <p
          className={
            saveResult.type === 'saved' && saveResult.newBest
              ? styles.newBest
              : styles.saveText
          }
        >
          {toSaveText(saveResult)}
        </p>
      )}
      <RecordBody status={status} record={record} scoreUnit={scoreUnit} />
    </section>
  )
}

// 카드 본문: 받는 중 / 비로그인 / 실패 / 기록
function RecordBody({
  status,
  record,
  scoreUnit,
}: Omit<ArcadeRecordCardProps, 'saveResult'>) {
  if (status === 'loading') {
    return <p className={styles.empty}>기록을 불러오는 중…</p>
  }
  if (status === 'needsLogin') {
    return (
      <p className={styles.empty}>
        로그인하면 최고 기록이 남습니다. 게임은 지금도 할 수 있습니다.
      </p>
    )
  }
  if (status === 'failed' || record === undefined) {
    return <p className={styles.empty}>기록을 불러오지 못했습니다.</p>
  }
  if (record.bestScore === null || record.bestElapsedMs === null) {
    return <p className={styles.empty}>아직 끝낸 판이 없습니다.</p>
  }
  return (
    <dl className={styles.stats}>
      <dt>최고 기록</dt>
      <dd>
        {record.bestScore} / {record.maxScore} {scoreUnit}
        {/* [React] 조건 && 화면: 다 맞히거나 깬 기록이면 표시를 붙인다 */}
        {isPerfect(record) && <span className={styles.perfect}>PERFECT</span>}
      </dd>
      <dt>걸린 시간</dt>
      <dd>{toElapsedText(record.bestElapsedMs)}</dd>
      <dt>끝낸 판</dt>
      <dd>{record.playCount}판</dd>
    </dl>
  )
}
