import { useState } from 'react'
import { GAME_PAGES, GAMES } from '../domains/game/games'
import { GAME_LOGOS } from '../vscode/gameLogos'
import { toWebTabId } from '../vscode/useEditorTabs'
import type { WorkbenchState } from '../vscode/useWorkbench'
import { isDoubleClick } from './doubleClick'
import { IdeIcon } from './IdeIcon'
import { ToolWindowAction } from './ToolWindowAction'
import toolWindowStyles from './ToolWindow.module.css'
import styles from './CommitToolWindow.module.css'

type CommitToolWindowProps = {
  workbench: WorkbenchState
}

// 왼쪽 Commit 창. 게임 목록을 커밋할 파일 목록(Changes)처럼 한 줄씩 보여 준다.
// 진짜 IntelliJ처럼 한 번 누르면 선택만 되고, 더블 클릭하거나 Enter를 누르면 게임 탭이 열린다.
// 목록은 VSCode 화면의 Extensions, Settings 창의 Plugins와 같다
export function CommitToolWindow({ workbench }: CommitToolWindowProps) {
  const { layout, editorTabs, sideBarWidth } = workbench
  const { activeTabId } = editorTabs
  // [React] useState: 선택된 줄의 탭 id. 처음에는 에디터에서 보고 있는 탭이라, 그 탭이 게임이면 그 줄이 선택돼 있다
  const [selectedTabId, setSelectedTabId] = useState(activeTabId)
  // [React] 지난번에 그릴 때의 탭을 기억해 두고, 달라졌으면 그리는 도중에 선택도 바꾼다.
  // React는 화면에 보여 주기 전에 새 값으로 바로 다시 그려서, 예전 줄이 선택된 모습은 보이지 않는다
  const [previousTabId, setPreviousTabId] = useState(activeTabId)
  if (activeTabId !== previousTabId) {
    setPreviousTabId(activeTabId)
    setSelectedTabId(activeTabId)
  }

  return (
    <section
      className={toolWindowStyles.toolWindow}
      style={{ width: sideBarWidth.size }}
      aria-label="Commit"
    >
      <div className={toolWindowStyles.header}>
        <span className={toolWindowStyles.title}>Commit</span>
        <div className={toolWindowStyles.spacer} />
        <ToolWindowAction icon="expandAll" label="Expand All" />
        <ToolWindowAction icon="collapseAll" label="Collapse All" />
        <ToolWindowAction icon="moreVertical" label="Options" />
        <ToolWindowAction
          icon="hide"
          label="Hide"
          onClick={layout.toggleSideBar}
        />
      </div>
      <div className={styles.changes}>
        {/* 묶음 제목은 모양만 있고 접히지 않는다 */}
        <div className={styles.group}>
          <IdeIcon name="chevronDown" />
          <span className={styles.checkbox} aria-hidden="true" />
          <strong>Changes</strong>
          <span className={styles.secondary}>{GAME_PAGES.length} files</span>
        </div>
        <ul className={styles.list}>
          {/* [React] 배열.map: 게임마다 한 줄씩 만든다. key는 React가 줄을 구분하는 값 */}
          {GAME_PAGES.map((page) => {
            const game = GAMES[page]
            const tabId = toWebTabId(page)
            const isSelected = selectedTabId === tabId
            return (
              <li key={page}>
                <button
                  type="button"
                  className={isSelected ? styles.selectedRow : styles.row}
                  aria-current={isSelected}
                  title={game.description}
                  onClick={(event) => {
                    setSelectedTabId(tabId)
                    if (isDoubleClick(event.detail)) {
                      editorTabs.openTab(tabId)
                    }
                  }}
                  // [React] onKeyDown: 키보드를 눌렀을 때. 스페이스는 브라우저가 한 번 누른 것으로 바꿔 줘서 선택만 된다
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      event.preventDefault()
                      setSelectedTabId(tabId)
                      editorTabs.openTab(tabId)
                    }
                  }}
                >
                  {/* 커밋할 파일을 고르는 네모. 모양만 있다 */}
                  <span className={styles.checkbox} aria-hidden="true" />
                  <span className={styles.logo}>{GAME_LOGOS[game.logo]}</span>
                  <span className={styles.name}>{game.name}</span>
                  <span className={styles.secondary}>{game.description}</span>
                </button>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
