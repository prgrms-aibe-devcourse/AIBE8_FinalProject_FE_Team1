import { GAME_PAGES, GAMES, type GamePage } from '../domains/game/games'
import { GAME_LOGOS } from '../vscode/gameLogos'
import { toWebTabId } from '../vscode/useEditorTabs'
import type { WorkbenchState } from '../vscode/useWorkbench'
import styles from './PluginList.module.css'

type PluginListProps = {
  workbench: WorkbenchState
}

// Settings 창의 Plugins 목차. VSCode 화면의 Extensions와 같은 게임 목록을 설치된 플러그인 모양으로 보여 준다
export function PluginList({ workbench }: PluginListProps) {
  // 게임을 고르면 Settings 창을 닫고 게임 탭을 연다
  const openGame = (page: GamePage) => {
    workbench.closeModal()
    workbench.editorTabs.openTab(toWebTabId(page))
  }

  return (
    <div className={styles.plugins}>
      <p className={styles.installed}>Installed ({GAME_PAGES.length})</p>
      <ul className={styles.list}>
        {/* [React] 배열.map: 게임마다 한 줄씩 만든다. key는 React가 줄을 구분하는 값 */}
        {GAME_PAGES.map((page) => {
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
    </div>
  )
}
