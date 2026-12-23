// 퀴즈 문제 만들기. HTTP 상태 코드와 포트 번호 퀴즈가 같이 쓴다.
// 화면과 상관없는 계산만 둔다: 문제 섞기, 보기 고르기

// 한 판의 문제 수. 서버 ArcadeGame의 퀴즈 최고 점수(maxScore = 10)와 같아야 한다
export const QUESTION_COUNT = 10
// 한 문제의 보기 수
export const CHOICE_COUNT = 4

// 문제의 재료 한 줄. 예) { answer: '404', label: 'Not Found', hint: '그런 리소스가 없다' }
export type QuizItem = {
  answer: string
  label: string
  hint: string
}

// 문제 방향
// - toLabel: 코드(포트)를 보여 주고 이름을 고른다. 예) 404 → Not Found
// - toAnswer: 이름을 보여 주고 코드(포트)를 고른다. 예) Not Found → 404
export type QuizDirection = 'toLabel' | 'toAnswer'

// 화면에 낼 문제 하나. choices 중 correctIndex번째가 정답이다
export type QuizQuestion = {
  item: QuizItem
  direction: QuizDirection
  choices: string[]
  correctIndex: number
}

// 피셔-예이츠 섞기. 원래 배열은 그대로 두고 섞은 새 배열을 돌려준다
function shuffle<T>(values: readonly T[]): T[] {
  const shuffled = [...values]
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]]
  }
  return shuffled
}

// 방향에 따라 보기에 쓰는 글자 (이름 또는 코드)
function toChoiceText(item: QuizItem, direction: QuizDirection) {
  return direction === 'toLabel' ? item.label : item.answer
}

// 한 판의 문제. 재료에서 겹치지 않게 QUESTION_COUNT개를 뽑고, 문제마다 방향을 무작위로 정하고,
// 오답 보기는 같은 재료의 다른 줄에서 고른다
export function createQuiz(items: readonly QuizItem[]): QuizQuestion[] {
  return shuffle(items)
    .slice(0, QUESTION_COUNT)
    .map((item) => {
      const direction: QuizDirection =
        Math.random() < 0.5 ? 'toLabel' : 'toAnswer'
      const wrongChoices = shuffle(items.filter((other) => other !== item))
        .slice(0, CHOICE_COUNT - 1)
        .map((other) => toChoiceText(other, direction))
      const choices = shuffle([toChoiceText(item, direction), ...wrongChoices])
      return {
        item,
        direction,
        choices,
        correctIndex: choices.indexOf(toChoiceText(item, direction)),
      }
    })
}
