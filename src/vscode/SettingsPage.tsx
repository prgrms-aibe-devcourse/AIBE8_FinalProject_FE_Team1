import { useState } from 'react'
import { SettingItemList } from './SettingItemList'
import {
  findSettingItems,
  SETTING_SECTIONS,
  type SettingSection,
  type SettingsValues,
} from './settingItems'
import styles from './SettingsPage.module.css'

// VSCode Settings 모양 (와이어프레임 P-09a). 모달(ModalEditor) 안에 뜬다 (#134). 왼쪽 목차, 위쪽 검색, 오른쪽 설정 목록
// initialSection: 처음 보여 줄 목차 (톱니바퀴 메뉴 Themes → Appearance)
export function SettingsPage({
  settings,
  initialSection,
}: {
  settings: SettingsValues
  initialSection: SettingSection
}) {
  const [query, setQuery] = useState('')
  const [selectedSection, setSelectedSection] = useState(initialSection)

  const isSearching = query.trim() !== ''

  return (
    <div className={styles.settingsPage}>
      <input
        className={styles.search}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search settings"
        aria-label="Search settings"
      />
      <div className={styles.body}>
        <nav className={styles.toc}>
          {SETTING_SECTIONS.map((section) => (
            <button
              key={section}
              type="button"
              className={
                !isSearching && section === selectedSection
                  ? `${styles.tocItem} ${styles.selected}`
                  : styles.tocItem
              }
              onClick={() => {
                setQuery('')
                setSelectedSection(section)
              }}
            >
              {section}
            </button>
          ))}
        </nav>
        <SettingItemList
          items={findSettingItems(settings, selectedSection, query)}
        />
      </div>
    </div>
  )
}
