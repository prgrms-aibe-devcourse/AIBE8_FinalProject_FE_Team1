import type { GamePage } from '../domains/game/games'
import { HTTP_STATUS_QUIZ, PORT_QUIZ } from '../domains/game/arcade/quizGames'
import { ForgeScreen } from './ForgeScreen'
import { MinesweeperScreen } from './MinesweeperScreen'
import { OmokScreen } from './OmokScreen'
import { QuizScreen } from './QuizScreen'

type GameScreenProps = {
  page: GamePage
  // 작은 창 안이면 true. 대장간은 창에서 간단한 화면을 보여 준다 (#252)
  isInWindow?: boolean
}

// 게임 화면 (#143). 웹 페이지 탭과 작은 창이 같이 쓴다. 게임 이름표마다 그 게임의 화면을 돌려준다.
// HTTP 상태 코드와 포트 번호는 같은 퀴즈 화면에 설정만 바꿔 넣는다
export function GameScreen({ page, isInWindow = false }: GameScreenProps) {
  // [React] switch로 이름표마다 다른 컴포넌트를 돌려준다. key: 두 퀴즈가 같은 QuizScreen이라,
  // 탭을 바꿔 다른 퀴즈가 들어오면 진행 상태를 넘겨받지 않고 처음부터 새로 그리게 한다
  switch (page) {
    case 'omok':
      return <OmokScreen />
    case 'forge':
      return <ForgeScreen isInWindow={isInWindow} />
    case 'http-status':
      return <QuizScreen key={page} quizGame={HTTP_STATUS_QUIZ} />
    case 'port':
      return <QuizScreen key={page} quizGame={PORT_QUIZ} />
    case 'minesweeper':
      return <MinesweeperScreen />
  }
}
