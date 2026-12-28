import { useState } from 'react'
import type { ForgeDuelResult } from '../api/forge'
import { useFriends } from '../domains/friend/useFriends'
import {
  formatGold,
  formatPowerBonus,
  type ForgeState,
} from '../domains/game/forge/useForge'
import { ForgeBattle } from './ForgeBattle'
import {
  toCheckpointName,
  toEvaluateTone,
  toEvaluateWord,
  toOpponentName,
} from './forgeNotebookText'
import { Code, NotebookCell } from './NotebookCell'
import styles from './ForgeNotebook.module.css'

// 최근 결투를 몇 줄까지 보여 줄지
const RECENT_DUEL_ROWS = 5

type ForgeEvaluateCellProps = {
  // ForgeScreen이 넘겨주는 대장간 데이터와 버튼 동작
  forge: ForgeState
}

// 결투 셀 (#212, 친구와 전투 연출 #246): evaluate(default, baseline). 대표 무기로 AI나 친구와 겨룬다.
// AI는 내 대표 무기와 같은 무기로 싸우되 조금 약하다. 친구는 접속해 있지 않아도 친구의 대표 무기와 겨룬다.
// 버튼을 누르면 전투를 재생하고, 끝나면 아래 표에 최근 결투가 평가 결과처럼(better·tie·worse) 쌓인다
export function ForgeEvaluateCell({ forge }: ForgeEvaluateCellProps) {
  const { profile, weapons, duels, catalog } = forge
  const representative = weapons.find((weapon) => weapon.representative)
  const { friends, errorMessage: friendsError } = useFriends()
  // [React] useState: 고른 친구의 회원 id. 고르기 전이면 undefined
  const [friendId, setFriendId] = useState<number>()
  // [React] useState: 재생할 결투. finish를 부르면 useForge가 기다림을 끝내고 골드와 기록을 바꾼다
  const [battle, setBattle] = useState<{
    result: ForgeDuelResult
    finish: () => void
  }>()
  // [React] useState: 방금 신청한 결투를 서버가 거절했는지
  const [isRejected, setIsRejected] = useState(false)
  if (profile === undefined) {
    return null
  }

  // opponentId가 없으면 AI와 겨룬다
  const handleDuel = async (opponentId?: number) => {
    setIsRejected(false)
    const duel = await forge.duel(
      // Promise는 finish가 불릴 때 끝난다. 그때까지 useForge가 기다린다
      (result) =>
        new Promise((finish) => {
          setBattle({ result, finish })
        }),
      opponentId,
    )
    setIsRejected(duel === undefined)
  }

  const isDuelBlocked = forge.isBusy || profile.remainingDuels === 0
  // 서버가 거절한 이유는 useForge가 로그 맨 뒤에 남긴다
  const lastLog = forge.logs.at(-1)

  return (
    <NotebookCell
      count={5}
      source={
        <>
          <Code tone="var">report</Code> = <Code tone="fn">evaluate</Code>(
          <Code tone="var">ckpts</Code>.<Code tone="var">default</Code>,{' '}
          <Code tone="var">baseline</Code>=<Code tone="str">'ai'</Code>){'   '}
          <Code tone="cm">
            # 결투: 대표 무기(default)로 AI나 친구와 겨룬다. better 승 · tie 무
            · worse 패
          </Code>
        </>
      }
    >
      {/* [React] 조건 ? A : B: 대표 무기가 없으면 파이썬 오류처럼 안내 */}
      {representative === undefined ? (
        <span className={styles.bad}>
          ValueError: no default checkpoint{'   '}
          <span className={styles.note}>
            # 무기를 만들거나 Set as default를 누르세요
          </span>
        </span>
      ) : (
        <div className={styles.evaluateRow}>
          <button
            type="button"
            className={`${styles.widget} ${styles.evaluate}`}
            disabled={isDuelBlocked}
            onClick={() => void handleDuel()}
          >
            <i className="codicon codicon-beaker" />
            Evaluate vs AI
            <small>{profile.remainingDuels} runs left today</small>
          </button>
          <span className={styles.dim}>
            {toCheckpointName(representative)} · score{' '}
            {formatGold(representative.power)}
            {/* [React] &&: 계정 보너스가 있을 때만 점수 옆에 붙인다 */}
            {catalog !== undefined && profile.powerBonus > 0 && (
              <> (+{formatPowerBonus(profile.powerBonus, catalog)})</>
            )}{' '}
            · record {profile.duelWins}W {profile.duelDraws}D{' '}
            {profile.duelLosses}L
          </span>
          <div className={styles.friendDuel}>
            {/* [React] value + onChange: 고른 값을 state에 두고, 바꿀 때마다 state를 바꾼다.
                값이 빈 글자인 첫 줄은 아직 고르지 않은 상태다 */}
            <select
              className={styles.friendSelect}
              aria-label="결투할 친구"
              value={friendId ?? ''}
              disabled={friends === undefined || friends.length === 0}
              onChange={(event) =>
                setFriendId(
                  event.target.value === ''
                    ? undefined
                    : Number(event.target.value),
                )
              }
            >
              <option value="">Select friend…</option>
              {/* [React] map: 친구마다 고를 수 있는 한 줄. friends?.는 아직 받는 중이면 건너뛴다 */}
              {friends?.map((friend) => (
                <option key={friend.memberId} value={friend.memberId}>
                  {friend.nickname}
                </option>
              ))}
            </select>
            <button
              type="button"
              className={styles.smallButton}
              disabled={isDuelBlocked || friendId === undefined}
              onClick={() => void handleDuel(friendId)}
            >
              <i className="codicon codicon-organization" />
              Evaluate vs friend
            </button>
            {friends?.length === 0 && (
              <span className={styles.note}>
                # 아직 친구가 없습니다. 왼쪽 아래 톱니바퀴 → Friends에서 추가
              </span>
            )}
            {friendsError !== undefined && (
              <span className={styles.bad}>{friendsError}</span>
            )}
          </div>
        </div>
      )}

      {isRejected && lastLog?.type === 'error' && (
        <p className={styles.bad} role="alert">
          RuntimeError: {lastLog.message}
        </p>
      )}

      {/* [React] key에 결투 id: 새 결투마다 ForgeBattle을 새로 만들어 처음부터 재생한다 */}
      {battle !== undefined && (
        <ForgeBattle
          key={battle.result.duel.id}
          result={battle.result}
          onFinish={battle.finish}
        />
      )}

      {duels.length > 0 && (
        <div className={styles.tableScroll}>
          <table className={styles.dataFrame}>
            <thead>
              <tr>
                <th>result</th>
                <th>model</th>
                <th>vs</th>
                <th>score</th>
                <th>baseline</th>
                <th>credits</th>
              </tr>
            </thead>
            <tbody>
              {/* [React] map: 최근 결투 한 판마다 한 줄 */}
              {duels.slice(0, RECENT_DUEL_ROWS).map((duel) => (
                <tr key={duel.id}>
                  <td className={styles[toEvaluateTone(duel.result)]}>
                    {toEvaluateWord(duel.result)}
                  </td>
                  <td>
                    {toCheckpointName(duel.myWeapon)}@{duel.myWeapon.level}
                  </td>
                  <td>
                    {toOpponentName(duel)}
                    {duel.opponentWeapon !== null &&
                      ` ${toCheckpointName(duel.opponentWeapon)}@${duel.opponentWeapon.level}`}
                    {/* 친구가 나에게 건 판 */}
                    {duel.defended && (
                      <span className={styles.note}> # 방어</span>
                    )}
                  </td>
                  <td>{duel.myScore}</td>
                  <td>{duel.opponentScore}</td>
                  <td>+{formatGold(duel.rewardGold)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </NotebookCell>
  )
}
