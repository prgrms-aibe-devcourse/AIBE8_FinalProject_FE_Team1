import { GAMES, type GamePage } from '../domains/game/games'
import { ForgeScreen } from './ForgeScreen'
import { OmokScreen } from './OmokScreen'
import styles from './GameScreen.module.css'

type GameScreenProps = {
  page: GamePage
}

// 게임 화면 (#143). 웹 페이지 탭과 작은 창이 같이 쓴다.
// 오목(#147)과 천년의 대장간(#207)은 실제 화면, 나머지는 게임마다 다음 이슈에서 실제 화면으로 바꾼다
export function GameScreen({ page }: GameScreenProps) {
  if (page === 'omok') {
    return <OmokScreen />
  }
  if (page === 'forge') {
    return <ForgeScreen />
  }
  const game = GAMES[page]
  return (
    <div className={styles.gameScreen}>
      <i className={`codicon codicon-${game.icon} ${styles.icon}`} />
      <h1 className={styles.name}>{game.name}</h1>
      <p className={styles.message}>게임 화면은 준비 중입니다.</p>
    </div>
  )
}
