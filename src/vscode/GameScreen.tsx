import { GAMES, type GamePage } from '../domains/game/games'
import styles from './GameScreen.module.css'

type GameScreenProps = {
  page: GamePage
}

// 게임 화면 (#143). 웹 페이지 탭과 작은 창이 같이 쓴다.
// 지금은 임시 화면이고, 오목 옮기기부터 게임마다 다음 이슈에서 실제 화면으로 바꾼다
export function GameScreen({ page }: GameScreenProps) {
  const game = GAMES[page]
  return (
    <div className={styles.gameScreen}>
      <i className={`codicon codicon-${game.icon} ${styles.icon}`} />
      <h1 className={styles.name}>{game.name}</h1>
      <p className={styles.message}>게임 화면은 준비 중입니다.</p>
    </div>
  )
}
