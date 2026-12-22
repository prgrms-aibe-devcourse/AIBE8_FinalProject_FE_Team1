import type { ArcadeGame } from '../../../api/arcade'
import { HTTP_STATUS_ITEMS } from './httpStatusQuestions'
import { PORT_ITEMS } from './portQuestions'
import type { QuizItem, QuizQuestion } from './quiz'

// 퀴즈 게임 두 개의 설정. 퀴즈 화면(vscode/QuizScreen) 하나가 이 설정만 바꿔 두 게임을 그린다
export type QuizGame = {
  // 기록을 남길 때 서버에 보내는 게임 이름
  game: ArcadeGame
  title: string
  description: string
  items: QuizItem[]
  // 문제 칸에 코드처럼 보여 줄 한 줄. 모르는 자리는 ___
  toPrompt: (question: QuizQuestion) => string
  // 문제 칸 위에 보일 질문
  toAsk: (question: QuizQuestion) => string
}

export const HTTP_STATUS_QUIZ: QuizGame = {
  game: 'HTTP_STATUS',
  title: 'HTTP 상태 코드',
  description:
    '응답 줄의 빈칸을 채워 보세요. 10문제를 얼마나 빨리, 많이 맞히는지 기록합니다.',
  items: HTTP_STATUS_ITEMS,
  // 예) "HTTP/1.1 404 ___" / "HTTP/1.1 ___ Not Found"
  toPrompt: ({ item, direction }) =>
    direction === 'toLabel'
      ? `HTTP/1.1 ${item.answer} ___`
      : `HTTP/1.1 ___ ${item.label}`,
  toAsk: ({ direction }) =>
    direction === 'toLabel'
      ? '이 상태 코드의 이름은?'
      : '이 이름의 상태 코드는?',
}

export const PORT_QUIZ: QuizGame = {
  game: 'PORT',
  title: '포트 번호',
  description:
    '기본 포트와 서비스를 짝지어 보세요. 10문제를 얼마나 빨리, 많이 맞히는지 기록합니다.',
  items: PORT_ITEMS,
  // 예) "localhost:6379  # ___" / "localhost:___  # Redis"
  toPrompt: ({ item, direction }) =>
    direction === 'toLabel'
      ? `localhost:${item.answer}  # ___`
      : `localhost:___  # ${item.label}`,
  toAsk: ({ direction }) =>
    direction === 'toLabel'
      ? '이 포트를 기본으로 쓰는 것은?'
      : '이 서비스의 기본 포트는?',
}
