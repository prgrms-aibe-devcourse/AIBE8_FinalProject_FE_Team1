import type { KeyboardEvent } from 'react'
import { QUESTION_COUNT } from '../domains/game/arcade/quiz'
import type { QuizGame } from '../domains/game/arcade/quizGames'
import { toElapsedText } from '../domains/game/arcade/arcadeRecord'
import { useQuiz } from '../domains/game/arcade/useQuiz'
import { ArcadeRecordCard } from './ArcadeRecordCard'
import styles from './QuizScreen.module.css'

// [React] props: 부모(GameScreen)가 넘겨주는 값
type QuizScreenProps = {
  // HTTP 상태 코드 또는 포트 번호 퀴즈 설정 (domains/game/arcade/quizGames.ts)
  quizGame: QuizGame
}

// 보기 버튼의 모양: 고르기 전 / 정답 / 고른 오답 / 고르지 않은 오답(흐리게)
function toChoiceClass(
  choiceIndex: number,
  correctIndex: number,
  pickedIndex: number | undefined,
) {
  if (pickedIndex === undefined) {
    return styles.choice
  }
  if (choiceIndex === correctIndex) {
    return `${styles.choice} ${styles.correct}`
  }
  if (choiceIndex === pickedIndex) {
    return `${styles.choice} ${styles.wrong}`
  }
  return `${styles.choice} ${styles.dimmed}`
}

// 퀴즈 화면. HTTP 상태 코드 · 포트 번호 퀴즈가 같이 쓴다. 웹 페이지 탭과 작은 창에 들어간다.
// 왼쪽: 시작 전(설명·시작 버튼) → 푸는 중(질문·코드 한 줄·보기 4개) → 다 풂(점수·시간·문제 다시 보기) / 오른쪽: 내 기록
// 보기는 숫자 키 1~4로도 고를 수 있다 (화면을 한 번 누른 뒤)
export function QuizScreen({ quizGame }: QuizScreenProps) {
  const quiz = useQuiz(quizGame)
  const { question, pickedIndex } = quiz

  // [React] onKeyDown: 화면에 초점이 있을 때 키를 누르면 불린다. 1~4는 보기, Enter는 시작·다시 하기
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Enter' && quiz.phase !== 'playing') {
      quiz.start()
      return
    }
    const choiceIndex = Number(event.key) - 1
    if (
      question !== undefined &&
      choiceIndex >= 0 &&
      choiceIndex < question.choices.length
    ) {
      quiz.pick(choiceIndex)
    }
  }

  return (
    // [React] tabIndex={0}: div도 초점을 받을 수 있게 해서 숫자 키를 받는다
    <div className={styles.quizScreen} tabIndex={0} onKeyDown={handleKeyDown}>
      <div className={styles.content}>
        <header className={styles.header}>
          <h1 className={styles.title}>{quizGame.title}</h1>
          <p className={styles.description}>{quizGame.description}</p>
        </header>
        <div className={styles.layout}>
          <section className={styles.main}>
            {/* [React] 조건 && 화면: 단계마다 왼쪽 칸에 다른 내용을 그린다 */}
            {quiz.phase === 'ready' && (
              <div className={styles.center}>
                <p className={styles.guide}>
                  문제 {quizGame.items.length}개 중 {QUESTION_COUNT}문제가
                  무작위로 나옵니다.
                </p>
                <button
                  type="button"
                  className={styles.primary}
                  onClick={quiz.start}
                >
                  시작 (Enter)
                </button>
              </div>
            )}
            {quiz.phase === 'playing' && question !== undefined && (
              <>
                <div className={styles.progress}>
                  <span>
                    {quiz.index + 1} / {quiz.questionCount}
                  </span>
                  <span>맞힘 {quiz.correctCount}</span>
                  <span className={styles.clock}>
                    {toElapsedText(quiz.elapsedMs)}
                  </span>
                </div>
                <p className={styles.ask}>{quizGame.toAsk(question)}</p>
                <pre className={styles.prompt}>
                  {quizGame.toPrompt(question)}
                </pre>
                <ol className={styles.choices}>
                  {/* [React] map: 보기 4개를 버튼으로 하나씩 그린다. key는 보기 글자 (한 문제 안에서 겹치지 않는다) */}
                  {question.choices.map((choice, choiceIndex) => (
                    <li key={choice}>
                      <button
                        type="button"
                        className={toChoiceClass(
                          choiceIndex,
                          question.correctIndex,
                          pickedIndex,
                        )}
                        // 정답을 보여 주는 동안에는 누를 수 없다
                        disabled={pickedIndex !== undefined}
                        onClick={() => quiz.pick(choiceIndex)}
                      >
                        <span className={styles.key}>{choiceIndex + 1}</span>
                        {choice}
                      </button>
                    </li>
                  ))}
                </ol>
                {/* [React] 조건 && 화면: 보기를 고른 뒤에만 설명 한 줄을 주석처럼 보여 준다 */}
                {pickedIndex !== undefined && (
                  <p className={styles.hint}>
                    {`// ${question.item.answer} ${question.item.label} — ${question.item.hint}`}
                  </p>
                )}
              </>
            )}
            {quiz.phase === 'finished' && (
              <>
                <div className={styles.result}>
                  <span className={styles.score}>
                    {quiz.correctCount} / {quiz.questionCount}
                  </span>
                  <span className={styles.clock}>
                    {toElapsedText(quiz.elapsedMs)}
                  </span>
                  <button
                    type="button"
                    className={styles.primary}
                    onClick={quiz.start}
                  >
                    다시 하기 (Enter)
                  </button>
                </div>
                <ol className={styles.reviews}>
                  {/* [React] map: 푼 문제를 하나씩 정답과 함께 다시 보여 준다 */}
                  {quiz.reviews.map(({ question: reviewed, isCorrect }) => (
                    <li
                      key={reviewed.item.answer}
                      className={
                        isCorrect ? styles.reviewCorrect : styles.reviewWrong
                      }
                    >
                      <i
                        className={`codicon codicon-${isCorrect ? 'pass' : 'error'}`}
                      />
                      <code>
                        {reviewed.item.answer} {reviewed.item.label}
                      </code>
                      <span className={styles.reviewHint}>
                        {reviewed.item.hint}
                      </span>
                    </li>
                  ))}
                </ol>
              </>
            )}
          </section>
          <aside className={styles.side}>
            <ArcadeRecordCard
              status={quiz.records.status}
              record={quiz.records.record}
              scoreUnit="문제"
              saveResult={quiz.saveResult}
            />
          </aside>
        </div>
      </div>
    </div>
  )
}
