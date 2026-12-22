import { useState } from 'react'
import { formatGold, useForge } from '../domains/game/forge/useForge'
import { ForgeArmory } from './ForgeArmory'
import { ForgeCollectionPanel } from './ForgeCollectionPanel'
import { ForgeDuelPanel } from './ForgeDuelPanel'
import { ForgeRankingPanel } from './ForgeRankingPanel'
import styles from './Forge.module.css'

// 위쪽 탭: 대장간(무기고) / 결투 / 랭킹 / 도감
const TABS = [
  ['armory', '대장간'],
  ['duel', '결투'],
  ['ranking', '랭킹'],
  ['collection', '도감'],
] as const
type ForgeTab = (typeof TABS)[number][0]

// 천년의 대장간 화면 (#207). Extensions에서 「천년의 대장간」을 누르면 웹 페이지 탭과 작은 창에 들어간다 (GameScreen).
// 위쪽: 제목·닉네임·골드·출석 버튼 / 알림 한 줄 / 탭 / 탭 내용
export function ForgeScreen() {
  const forge = useForge()
  // [React] useState: 지금 보고 있는 탭. 탭을 누르면 바뀌고 아래 내용이 그 탭으로 바뀐다
  const [tab, setTab] = useState<ForgeTab>('armory')

  // [React] 조건에 따라 다른 화면을 돌려준다: 받는 중 / 비로그인 / 실패면 안내 한 줄만
  if (forge.status === 'loading') {
    return <p className={styles.center}>대장간을 여는 중입니다.</p>
  }
  if (forge.status === 'needsLogin') {
    return (
      <p className={styles.center}>로그인하면 대장간에 들어갈 수 있습니다.</p>
    )
  }
  if (forge.status === 'failed' || forge.profile === undefined) {
    return <p className={styles.centerError}>{forge.errorMessage}</p>
  }

  const { profile } = forge

  return (
    <div className={styles.forgeScreen}>
      <div className={styles.content}>
        <header className={styles.header}>
          <div>
            <h1 className={styles.title}>천년의 대장간</h1>
            <p className={styles.subtitle}>
              {profile.nickname ?? '이름 없는 대장장이'}의 대장간
            </p>
          </div>
          <div className={styles.wallet}>
            <span className={styles.gold}>{formatGold(profile.gold)}G</span>
            <button
              type="button"
              className={styles.primaryButton}
              disabled={profile.attendedToday || forge.isBusy}
              onClick={() => void forge.attend()}
            >
              {/* [React] 조건 ? A : B: 오늘 이미 받았으면 연속 출석 일수를 보여 준다 */}
              {profile.attendedToday
                ? `출석 완료 (${profile.attendanceStreak}일 연속)`
                : '출석하고 골드 받기'}
            </button>
          </div>
        </header>

        {/* [React] &&: 버튼을 누른 결과가 있을 때만 알림 한 줄 */}
        {forge.notice !== undefined && (
          <p className={`${styles.notice} ${styles[forge.notice.tone]}`}>
            {forge.notice.text}
          </p>
        )}

        <nav className={styles.tabs}>
          {/* [React] map: 탭 4개를 버튼으로. 지금 탭에는 밑줄 */}
          {TABS.map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={`${styles.tab} ${tab === id ? styles.activeTab : ''}`}
              onClick={() => setTab(id)}
            >
              {label}
            </button>
          ))}
        </nav>

        {/* [React] 지금 탭의 내용만 그린다. 랭킹·도감은 그 탭을 열 때 처음 받는다 */}
        {tab === 'armory' && <ForgeArmory forge={forge} />}
        {tab === 'duel' && <ForgeDuelPanel forge={forge} />}
        {tab === 'ranking' && <ForgeRankingPanel />}
        {tab === 'collection' && <ForgeCollectionPanel />}
      </div>
    </div>
  )
}
