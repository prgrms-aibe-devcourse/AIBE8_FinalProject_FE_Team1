import { apiClient } from './client'

// 혼자 하는 미니게임(HTTP 상태 코드·포트 번호 퀴즈, 지뢰찾기)의 내 기록 서버 요청 (BE 미니게임 기록).
// 랭킹은 없고 게임마다 내 최고 기록과 끝낸 판 수만 남는다. 모두 로그인해야 한다 (비로그인이면 401)

// 기록을 따로 두는 게임. 지뢰찾기는 난이도마다 따로 남는다 (백엔드 ArcadeGame)
export type ArcadeGame =
  | 'HTTP_STATUS'
  | 'PORT'
  | 'MINESWEEPER_BEGINNER'
  | 'MINESWEEPER_INTERMEDIATE'
  | 'MINESWEEPER_EXPERT'

// 게임 한 종류의 내 기록 (백엔드 ArcadeRecordResponse).
// 점수가 높을수록, 같으면 빠를수록 좋은 기록이다. 끝낸 판이 없으면 playCount 0에 best로 시작하는 값이 null
export type ArcadeRecord = {
  game: ArcadeGame
  // 한 판의 최고 점수. 퀴즈는 문제 수(10), 지뢰찾기는 지뢰가 없는 칸 수 (점수가 이 값이면 깬 판)
  maxScore: number
  playCount: number
  // 퀴즈는 맞힌 문제 수, 지뢰찾기는 연 칸 수
  bestScore: number | null
  bestElapsedMs: number | null
  // 최고 기록을 세운 시각 (한국 시간, 예: 2026-12-22T22:10:00)
  bestPlayedAt: string | null
}

// 판을 남긴 뒤의 내 기록. newBest면 이번 판이 최고 기록이 됐다
export type ArcadeRecordSaved = {
  record: ArcadeRecord
  newBest: boolean
}

// GET /api/games/arcade/records/me. 모든 게임이 ArcadeGame 순서대로 온다
export async function getMyArcadeRecords(): Promise<ArcadeRecord[]> {
  const response = await apiClient.get<ArcadeRecord[]>(
    '/api/games/arcade/records/me',
  )
  return response.data
}

// POST /api/games/arcade/records. 끝낸 판 하나를 남긴다. 점수가 0~maxScore를 벗어나면 400
export async function createArcadeRecord(
  game: ArcadeGame,
  score: number,
  elapsedMs: number,
): Promise<ArcadeRecordSaved> {
  const response = await apiClient.post<ArcadeRecordSaved>(
    '/api/games/arcade/records',
    { game, score, elapsedMs },
  )
  return response.data
}
