import { useState } from 'react'
import { MyPageContent } from '../vscode/MyPageContent'
import { MY_PAGE_SECTIONS } from '../vscode/myPageSections'
import { SettingItemList } from '../vscode/SettingItemList'
import {
  findSettingItems,
  SETTING_SECTIONS,
  toSettingsValues,
} from '../vscode/settingItems'
import type { WorkbenchState } from '../vscode/useWorkbench'
import { IdeIcon } from './IdeIcon'
import { PluginList } from './PluginList'
import styles from './SettingsDialog.module.css'

type SettingsDialogProps = {
  workbench: WorkbenchState
  // 지금 열린 창의 종류와 목차 (workbench.openModal)
  openModal: NonNullable<WorkbenchState['openModal']>
}

// IntelliJ의 Settings 창. VSCode 화면에서 따로 뜨는 설정과 마이페이지를 한 창에 담는다.
// 왼쪽 목차와 틀만 여기서 그리고, 항목과 동작은 VSCode 화면과 같은 것을 쓴다
export function SettingsDialog({ workbench, openModal }: SettingsDialogProps) {
  // [React] useState: 검색어. 넣으면 목차와 상관없이 모든 설정에서 찾는다
  const [query, setQuery] = useState('')
  const isSearching = query.trim() !== ''
  const showsSettings = isSearching || openModal.kind === 'settings'
  const { member, auth, closeModal } = workbench

  // IntelliJ 화면은 색과 아이콘이 정해져 있어, 골라도 바뀌는 것이 없는 설정은 뺀다
  const settingItems = findSettingItems(
    toSettingsValues(workbench),
    openModal.kind === 'settings' ? openModal.section : undefined,
    query,
  ).filter((item) => !item.isVscodeOnly)

  // 목차를 누르면 검색을 끝내고 그 목차를 연다
  const renderTocItem = (section: string, onSelect: () => void) => {
    const isSelected = !isSearching && openModal.section === section
    return (
      <button
        key={section}
        type="button"
        className={isSelected ? styles.selectedTocItem : styles.tocItem}
        aria-current={isSelected}
        onClick={() => {
          setQuery('')
          onSelect()
        }}
      >
        {section}
      </button>
    )
  }

  return (
    // 뒤 화면을 덮는 판. 판을 누르면 닫고, 창 안을 누른 것은 판까지 전달되지 않게 막는다
    <div className={styles.overlay} onMouseDown={closeModal}>
      <div
        className={styles.dialog}
        role="dialog"
        aria-modal="true"
        aria-label="Settings"
        // tabIndex={-1}: 창 안의 빈 곳을 눌러도 포커스가 창에 남아 Esc가 계속 먹는다
        tabIndex={-1}
        onMouseDown={(event) => event.stopPropagation()}
        // 창 위에 뜬 확인 창(회원 탈퇴)은 자기가 먼저 Esc를 받아 여기까지 오지 않게 막는다
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            closeModal()
          }
        }}
      >
        <header className={styles.titleBar}>Settings</header>
        <div className={styles.body}>
          <nav className={styles.toc} aria-label="Settings">
            <label className={styles.search}>
              <IdeIcon name="search" />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                aria-label="Search settings"
                autoFocus
              />
            </label>
            {/* [React] 배열.map: 목차마다 버튼을 하나씩 만든다 */}
            {SETTING_SECTIONS.map((section) =>
              renderTocItem(section, () => workbench.openSettings(section)),
            )}
            {renderTocItem('Plugins', workbench.openPlugins)}
            <span className={styles.tocGroup}>My Page</span>
            {MY_PAGE_SECTIONS.map((section) =>
              renderTocItem(section, () => workbench.openMyPage(section)),
            )}
          </nav>
          <div className={styles.content}>
            <h2 className={styles.heading}>
              {isSearching ? 'Search Results' : openModal.section}
            </h2>
            {/* [React] 조건 && 요소: 검색 중이거나 설정 목차면 설정 항목만 그린다 */}
            {showsSettings && <SettingItemList items={settingItems} />}
            {!isSearching && openModal.kind === 'plugins' && (
              <PluginList workbench={workbench} />
            )}
            {/* 마이페이지 목차는 로그인했을 때만 내용이 있다 */}
            {!isSearching && member && openModal.kind === 'myPage' && (
              <MyPageContent
                member={member}
                section={openModal.section}
                onNicknameChange={auth.changeNickname}
                onPasswordChange={workbench.changePassword}
                onWithdraw={auth.withdraw}
              />
            )}
            {!isSearching && !member && openModal.kind === 'myPage' && (
              <p className={styles.signInMessage}>
                로그인하면 내 정보를 볼 수 있습니다. 오른쪽 위 계정 아이콘에서
                로그인해 주세요.
              </p>
            )}
          </div>
        </div>
        <footer className={styles.buttons}>
          {/* 설정은 고르는 순간 바로 적용되므로 되돌리는 Cancel은 두지 않는다 */}
          <button
            type="button"
            className={styles.primaryButton}
            onClick={closeModal}
          >
            OK
          </button>
        </footer>
      </div>
    </div>
  )
}
