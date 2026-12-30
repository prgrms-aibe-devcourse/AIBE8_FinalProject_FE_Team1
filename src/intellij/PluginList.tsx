import { useState } from 'react'
import { GAMES, searchGamePages, type GamePage } from '../domains/game/games'
import { GAME_LOGOS } from '../vscode/gameLogos'
import { toWebTabId } from '../vscode/useEditorTabs'
import type { WorkbenchState } from '../vscode/useWorkbench'
import styles from './PluginList.module.css'

type PluginListProps = {
  workbench: WorkbenchState
}

// Settings 창의 Plugins 목차. VSCode 화면의 Extensions와 같은 게임 목록을 설치된 플러그인 모양으로 보여 준다
export function PluginList({ workbench }: PluginListProps) {
  // [React] useState: 검색창에 쓴 글자. 바뀔 때마다 이름이나 설명에 그 글자가 든 게임만 다시 그린다
  const [keyword, setKeyword] = useState('')
  const matchedPages = searchGamePages(keyword)
  // 게임을 고르면 Settings 창을 닫고 게임 탭을 연다
  const openGame = (page: GamePage) => {
    workbench.closeModal()
    workbench.editorTabs.openTab(toWebTabId(page))
  }

  return (
    <div className={styles.plugins}>
      <input
        className={styles.search}
        placeholder="Search installed plugins"
        aria-label="Search installed plugins"
        value={keyword}
        onChange={(event) => setKeyword(event.target.value)}
      />
      <p className={styles.installed}>Installed ({matchedPages.length})</p>
      <ul className={styles.list}>
        {/* [React] 배열.map: 게임마다 한 줄씩 만든다. key는 React가 줄을 구분하는 값 */}
        {matchedPages.map((page) => {
          const game = GAMES[page]
          return (
            <li key={page}>
              <button
                type="button"
                className={styles.plugin}
                onClick={() => openGame(page)}
              >
                <span className={styles.logo}>{GAME_LOGOS[game.logo]}</span>
                <span className={styles.texts}>
                  <span className={styles.name}>{game.name}</span>
                  <span className={styles.secondary}>{game.description}</span>
                  <span className={styles.secondary}>{game.publisher}</span>
                </span>
              </button>
            </li>
          )
        })}
      </ul>
      {matchedPages.length === 0 && (
        <p className={styles.installed}>Nothing found.</p>
      )}
    </div>
  )
}
