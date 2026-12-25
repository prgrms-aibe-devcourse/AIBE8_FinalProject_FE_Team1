import { useEffect, useRef, useState } from 'react'
import type { ForgeDuelResult } from '../api/forge'
import { toBlows, type Blow, type BlowMood } from '../domains/game/forge/battle'
import { formatGold } from '../domains/game/forge/useForge'
import { ForgeWeaponArt } from './ForgeWeaponArt'
import { toOpponentName } from './forgeNotebookText'
import { play, prefersReducedMotion, SHAKE } from './playMotion'
import styles from './ForgeBattle.module.css'

// 한 번 치는 장면의 시간. 5합이면 10번이라 약 3초
const BLOW_MS = 300

// 친구 로그에 붙는 말. 같은 세기면 합마다 돌아가며 쓴다
const SHOUTS: Record<BlowMood, string[]> = {
  strong: ['강타!', '혼신의 일격!', '급소를 노렸다!'],
  normal: ['파고든다!', '몰아붙인다!', '받아친다!'],
  weak: ['빗맞았다…', '막혔다…', '스쳤다…'],
}

const RESULT_TEXT = { WIN: '승리!', DRAW: '무승부', LOSE: '패배…' }
const RESULT_STYLE = {
  WIN: styles.win,
  DRAW: styles.draw,
  LOSE: styles.lose,
}

type ForgeBattleProps = {
  // 서버가 정한 결과와 타격값
  result: ForgeDuelResult
  // 다 보여 줬을 때(건너뛰기 포함) 부른다. 이때 골드와 기록이 바뀐다
  onFinish: () => void
}

// 결투 한 판을 재생한다 (#246): 두 무기가 번갈아 달려들고, 맞은 쪽은 흔들리며 체력이 준다. 아래에는 배틀 로그가 쌓인다.
// 결투마다 새로 시작해야 하므로 부르는 쪽이 key에 결투 id를 준다
export function ForgeBattle({ result, onFinish }: ForgeBattleProps) {
  const { duel } = result
  const blows = toBlows(result)
  // [React] useState: 지금까지 보여 준 타격 수. 늘어날 때마다 체력 바와 로그가 다시 그려진다.
  // 움직임 줄이기를 켠 사람은 처음부터 끝난 모습으로 시작한다
  const [shown, setShown] = useState(() =>
    prefersReducedMotion() ? blows.length : 0,
  )
  // [React] useRef: 화면에 보이게 할 전투 칸, 움직임을 재생할 두 무기, 스크롤할 로그. 화면을 다시 그릴 필요가 없어서 state가 아니다
  const battleRef = useRef<HTMLDivElement>(null)
  const myRef = useRef<HTMLDivElement>(null)
  const opponentRef = useRef<HTMLDivElement>(null)
  const logRef = useRef<HTMLOListElement>(null)

  const isFinished = shown === blows.length
  // 방금 친 타격. 아직 시작 전이면 undefined
  const blow: Blow | undefined = blows[shown - 1]

  // [React] useEffect + []: 처음 나타날 때 한 번. 결투 버튼 아래에 생겨 화면 밖일 수 있어서 보이는 곳까지 스크롤한다
  useEffect(() => {
    battleRef.current?.scrollIntoView({ block: 'nearest' })
  }, [])

  // [React] useEffect + [shown]: 한 장면을 보여 준 뒤 BLOW_MS가 지나면 다음 장면으로 넘어간다
  useEffect(() => {
    if (isFinished) {
      return
    }
    const timer = setTimeout(() => setShown(shown + 1), BLOW_MS)
    // [React] return 함수: 건너뛰거나 화면이 닫히면 예약해 둔 다음 장면을 취소한다
    return () => clearTimeout(timer)
  }, [shown, isFinished])

  // [React] useEffect: 끝까지 보여 주면 부모에게 알린다
  useEffect(() => {
    if (isFinished) {
      onFinish()
    }
  }, [isFinished, onFinish])

  // [React] useEffect + [shown]: 장면이 바뀔 때마다 친 쪽은 달려들고 맞은 쪽은 흔들린다. 로그는 맨 아래 줄이 보이게 한다
  const byMe = blow?.byMe
  const isStrong = blow?.mood === 'strong'
  useEffect(() => {
    if (logRef.current !== null) {
      logRef.current.scrollTop = logRef.current.scrollHeight
    }
    if (byMe === undefined) {
      return
    }
    // 나는 왼쪽, 상대는 오른쪽에 있어서 달려드는 방향이 반대다
    const distance = (byMe ? 1 : -1) * (isStrong ? 64 : 40)
    play(byMe ? myRef.current : opponentRef.current, {
      keyframes: [
        { transform: 'translateX(0) rotate(0)' },
        {
          transform: `translateX(${distance}px) rotate(${distance / 4}deg)`,
          offset: 0.4,
        },
        { transform: 'translateX(0) rotate(0)' },
      ],
      options: { duration: BLOW_MS, easing: 'ease-in-out' },
    })
    play(byMe ? opponentRef.current : myRef.current, {
      keyframes: SHAKE.map((frame) => ({
        ...frame,
        filter: `brightness(${isStrong ? 2.2 : 1.4})`,
      })),
      options: { duration: BLOW_MS * 0.6, delay: BLOW_MS * 0.4 },
    })
  }, [shown, byMe, isStrong])

  // AI는 내 대표 무기와 같은 무기를 들었다
  const opponentWeapon = duel.opponentWeapon ?? duel.myWeapon
  const opponentName = toOpponentName(duel)
  const myLabel = `내 ${duel.myWeapon.name} +${duel.myWeapon.level}`
  const opponentLabel = `${opponentName}의 ${opponentWeapon.name} +${opponentWeapon.level}`

  return (
    <div ref={battleRef} className={styles.battle}>
      <div className={styles.arena}>
        <div className={styles.fighter}>
          <span className={styles.name}>{myLabel}</span>
          <HpBar label="내 체력" hp={blow?.myHp ?? 100} />
          {/* [React] ref: 이 div를 myRef에 담아 두고 위 useEffect가 움직인다 */}
          <div ref={myRef} className={styles.weapon}>
            <ForgeWeaponArt {...duel.myWeapon} />
          </div>
          {/* [React] key가 바뀌면 숫자를 새로 만들어서, 맞을 때마다 튀어 오르는 움직임이 처음부터 재생된다 */}
          {blow?.byMe === false && !isFinished && (
            <Damage key={shown} blow={blow} />
          )}
        </div>
        <span className={styles.versus}>VS</span>
        <div className={styles.fighter}>
          <span className={styles.name}>{opponentLabel}</span>
          <HpBar label="상대 체력" hp={blow?.opponentHp ?? 100} />
          <div ref={opponentRef} className={`${styles.weapon} ${styles.flip}`}>
            <ForgeWeaponArt {...opponentWeapon} />
          </div>
          {blow?.byMe === true && !isFinished && (
            <Damage key={shown} blow={blow} />
          )}
        </div>
      </div>

      <ol ref={logRef} className={styles.log}>
        {/* [React] map: 지금까지 보여 준 타격마다 로그 한 줄 */}
        {blows.slice(0, shown).map((item, index) => (
          <li key={index} className={item.byMe ? styles.mine : styles.theirs}>
            [{item.round}합] {item.byMe ? myLabel : opponentLabel} ▶{' '}
            {duel.dummy ? toDetailText(item) : toActionText(item)}
          </li>
        ))}
      </ol>

      {/* [React] 조건 ? A : B: 끝났으면 승패와 받은 골드, 아니면 건너뛰기 버튼 */}
      {isFinished ? (
        <p className={`${styles.result} ${RESULT_STYLE[duel.result]}`}>
          {RESULT_TEXT[duel.result]} {duel.myScore} vs {duel.opponentScore} · +
          {formatGold(duel.rewardGold)} cr
        </p>
      ) : (
        <button
          type="button"
          className={styles.skip}
          onClick={() => setShown(blows.length)}
        >
          <i className="codicon codicon-debug-step-over" /> Skip
        </button>
      )}
    </div>
  )
}

// 체력 바. hp는 0~100
function HpBar({ label, hp }: { label: string; hp: number }) {
  return (
    <div
      className={styles.hp}
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(hp)}
    >
      <span
        className={hp <= 30 ? styles.hpLow : styles.hpFill}
        style={{ width: `${hp}%` }}
      />
    </div>
  )
}

// 맞은 쪽 위로 튀어 오르는 타격 숫자. 강타면 크고 금색이다
function Damage({ blow }: { blow: Blow }) {
  return (
    <span
      className={`${styles.damage} ${blow.mood === 'strong' ? styles.strong : ''}`}
    >
      -{Math.round(blow.damage)}
    </span>
  )
}

// 친구 로그: 액션감 있게. 예) 강타! 268. 상대의 체력을 0으로 만든 타격은 세기와 상관없이 마무리로 적는다
function toActionText({ byMe, mood, round, damage, myHp, opponentHp }: Blow) {
  const isFinishingBlow = (byMe ? opponentHp : myHp) === 0
  const shouts = SHOUTS[mood]
  const shout = isFinishingBlow
    ? '쓰러뜨렸다!'
    : shouts[(round - 1) % shouts.length]
  return `${shout} ${Math.round(damage)}`
}

// AI 로그: 계산이 보이게. 예) 102.33 · 운 +2.3% · 누적 193.95
function toDetailText({ damage, luckPercent, total }: Blow) {
  const sign = luckPercent >= 0 ? '+' : ''
  return `${damage.toFixed(2)} · 운 ${sign}${luckPercent.toFixed(1)}% · 누적 ${total.toFixed(2)}`
}
