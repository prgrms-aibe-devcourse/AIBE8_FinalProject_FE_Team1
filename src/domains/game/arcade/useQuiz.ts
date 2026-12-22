import { useEffect, useState } from 'react'
import { createQuiz, type QuizQuestion } from './quiz'
import type { QuizGame } from './quizGames'
import { useArcadeRecords, type ArcadeSaveResult } from './useArcadeRecords'
import { useStopwatch } from './useStopwatch'

// 보기를 고른 뒤 맞았는지 보여 주고 다음 문제로 넘어가기까지의 시간(ms)
const FEEDBACK_MS = 700

// 퀴즈 단계: 시작 전 / 푸는 중 / 다 풂
export type QuizPhase = 'ready' | 'playing' | 'finished'

// 퀴즈 한 판의 진행. 시작하면 문제를 새로 섞고 시간을 잰다.
// 보기를 고르면 잠깐 정답을 보여 준 뒤 다음 문제로 넘어가고, 마지막 문제를 고른 순간 시간이 멈추고 기록을 남긴다
export function useQuiz(quizGame: QuizGame) {
  const records = useArcadeRecords(quizGame.game)
  // [React] useState: 화면에 보일 값. 바뀌면 퀴즈 화면이 다시 그려진다
  const [phase, setPhase] = useState<QuizPhase>('ready')
  const [questions, setQuestions] = useState<QuizQuestion[]>([])
  // 지금 문제 번호 (0부터)
  const [index, setIndex] = useState(0)
  // 문제마다 고른 보기 번호. 아직 안 고른 문제는 없다 (길이 = 푼 문제 수)
  const [picks, setPicks] = useState<number[]>([])
  const [startedAt, setStartedAt] = useState<number>()
  const [finishedAt, setFinishedAt] = useState<number>()
  // 다 푼 판을 남긴 결과. 남기는 중이거나 시작 전이면 undefined
  const [saveResult, setSaveResult] = useState<ArcadeSaveResult>()

  const elapsedMs = useStopwatch(startedAt, finishedAt)
  const question = questions.at(index)
  // 지금 문제에서 고른 보기. 아직 안 골랐으면 undefined (정답 표시 중인지 이것으로 안다)
  const pickedIndex = picks.at(index)
  // 푼 문제마다 맞았는지. 다 푼 뒤 결과 화면에서 문제와 정답을 다시 보여 줄 때 쓴다
  const reviews = picks.map((each, i) => ({
    question: questions[i],
    isCorrect: each === questions[i].correctIndex,
  }))
  const correctCount = reviews.filter((review) => review.isCorrect).length

  const start = () => {
    setQuestions(createQuiz(quizGame.items))
    setIndex(0)
    setPicks([])
    setStartedAt(Date.now())
    setFinishedAt(undefined)
    setSaveResult(undefined)
    setPhase('playing')
  }

  // 보기를 고른다. 정답을 보여 주는 동안(이미 고름)에는 다시 고를 수 없다
  const pick = (choiceIndex: number) => {
    if (phase !== 'playing' || pickedIndex !== undefined) {
      return
    }
    const nextPicks = [...picks, choiceIndex]
    setPicks(nextPicks)
    if (nextPicks.length === questions.length) {
      finish(nextPicks)
    }
  }

  // 마지막 문제를 고른 순간 시간을 멈추고 기록을 남긴다
  const finish = (finalPicks: number[]) => {
    const endedAt = Date.now()
    setFinishedAt(endedAt)
    const score = finalPicks.filter(
      (each, i) => each === questions[i].correctIndex,
    ).length
    void records
      .saveRecord(score, Math.max(1, endedAt - (startedAt ?? endedAt)))
      .then(setSaveResult)
  }

  // [React] useEffect: 보기를 고르면 FEEDBACK_MS 동안 정답을 보여 준 뒤 다음 문제(또는 결과)로 넘어간다
  useEffect(() => {
    if (phase !== 'playing' || pickedIndex === undefined) {
      return
    }
    const timer = setTimeout(() => {
      if (index + 1 < questions.length) {
        setIndex(index + 1)
      } else {
        setPhase('finished')
      }
    }, FEEDBACK_MS)
    // [React] return 함수: 넘어가기 전에 화면이 닫히거나 다시 시작하면 타이머를 지운다
    return () => clearTimeout(timer)
  }, [phase, pickedIndex, index, questions.length])

  return {
    phase,
    question,
    index,
    questionCount: questions.length,
    pickedIndex,
    correctCount,
    reviews,
    elapsedMs,
    saveResult,
    records,
    start,
    pick,
  }
}

export type Quiz = ReturnType<typeof useQuiz>
