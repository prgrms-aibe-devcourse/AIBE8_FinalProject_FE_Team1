import { GAMES } from '../domains/game/games'
import { GameScreen } from './GameScreen'
import { IconButton } from './IconButton'
import type { WebPage } from './useEditorTabs'
import styles from './GameWindow.module.css'

// 작은 창 정보 (#143). 무엇을 그릴지(content)만 기억한다.
// 창이 떠 있으면 이 값이 있고, 닫으면 undefined가 된다 (값이 있는 것 자체가 창 모드)
export type GameWindowState = { content: WebPage }

// [React] props: 부모(Workbench)가 넘겨주는 값
type GameWindowProps = {
  gameWindow: GameWindowState
  // × 버튼을 누르면 창 정보를 비운다
  onClose: () => void
}

// 화면 오른쪽 아래에 떠 있는 작은 창 (유튜브 미니 플레이어처럼).
// 탭이 아니라서 탭 줄에 보이지 않고, 다른 탭으로 가도 그대로 떠 있다
export function GameWindow({ gameWindow, onClose }: GameWindowProps) {
  const game = GAMES[gameWindow.content]
  return (
    <div className={styles.gameWindow} role="dialog" aria-label={game.name}>
      <div className={styles.titleBar}>
        <i className={`codicon codicon-${game.icon}`} />
        <span className={styles.title}>{game.name}</span>
        <IconButton icon="close" label="Close Small Window" onClick={onClose} />
      </div>
      <GameScreen page={gameWindow.content} />
    </div>
  )
}
