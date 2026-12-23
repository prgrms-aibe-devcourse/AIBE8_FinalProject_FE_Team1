import type { ArcadeRecord } from '../../../api/arcade'

// 미니게임 기록을 화면에 보일 글자로 바꾼다. 퀴즈와 지뢰찾기가 같이 쓴다

// 걸린 시간 "분:초.10분의1초". 예) 83_450ms → "1:23.4", 9_000ms → "0:09.0"
export function toElapsedText(elapsedMs: number) {
  const totalTenths = Math.floor(elapsedMs / 100)
  const minutes = Math.floor(totalTenths / 600)
  const seconds = Math.floor((totalTenths % 600) / 10)
  const tenths = totalTenths % 10
  return `${minutes}:${String(seconds).padStart(2, '0')}.${tenths}`
}

// 최고 기록이 깬 판(다 맞힘·지뢰찾기 성공)인지
export function isPerfect(record: ArcadeRecord) {
  return record.bestScore === record.maxScore
}
