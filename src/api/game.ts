import { apiClient } from './client'

// 돌 색. 흑이 먼저 둔다
export type Stone = 'BLACK' | 'WHITE'

// 판 상태: 두는 중 / 흑 승리 / 백 승리 / 무승부(판이 꽉 참)
export type OmokStatus = 'PLAYING' | 'BLACK_WIN' | 'WHITE_WIN' | 'DRAW'

// 판 위의 한 점. row는 위에서부터, col은 왼쪽부터 0으로 센다
export type Position = {
  row: number
  col: number
}

// 오목 판 전체 (백엔드 OmokGameResponse). 모든 오목 API가 이 모양을 돌려준다.
// 바뀐 것만 오지 않고 매번 판 전체가 와서, 화면은 받은 판으로 처음부터 다시 그리기만 하면 된다
export type OmokGame = {
  // 판 번호 (무작위 8글자)
  id: string
  // 한 변의 칸 수 (15)
  size: number
  // size × size. 칸마다 돌 색, 비었으면 null
  board: (Stone | null)[][]
  // 지금 둘 차례
  turn: Stone
  status: OmokStatus
  // 마지막 수. 둔 수가 없으면 null
  lastMove: Position | null
  // 둔 순서. 첫 번째가 1수(흑)
  moves: Position[]
  // 이긴 다섯 돌의 위치. 진행 중이거나 기권으로 끝났으면 빈 배열
  winLine: Position[]
  // 기권으로 끝났는지 ("흑 승리"와 "흑 기권승" 구분)
  resigned: boolean
}

const OMOK_GAMES_PATH = '/api/public/omok/games'

// 새 판. 흑 차례인 빈 판을 받는다
export async function createOmokGame(): Promise<OmokGame> {
  const response = await apiClient.post<OmokGame>(OMOK_GAMES_PATH)
  return response.data
}

// 판 번호로 판 전체를 다시 받는다 (새로고침했을 때). 서버를 다시 켜서 판이 없으면 404
export async function getOmokGame(gameId: string): Promise<OmokGame> {
  const response = await apiClient.get<OmokGame>(`${OMOK_GAMES_PATH}/${gameId}`)
  return response.data
}

// 돌 두기. 지금은 한 화면에서 둘이 번갈아 두어서 화면이 차례 색(stone)을 보낸다
export async function placeOmokStone(
  gameId: string,
  stone: Stone,
  position: Position,
): Promise<OmokGame> {
  const response = await apiClient.post<OmokGame>(
    `${OMOK_GAMES_PATH}/${gameId}/moves`,
    { stone, ...position },
  )
  return response.data
}

// 마지막 한 수 무르기. 이긴 수를 무르면 다시 두는 중이 된다
export async function undoOmokMove(gameId: string): Promise<OmokGame> {
  const response = await apiClient.post<OmokGame>(
    `${OMOK_GAMES_PATH}/${gameId}/undo`,
  )
  return response.data
}

// 기권. 기권한 쪽(stone)의 상대가 이긴다
export async function resignOmokGame(
  gameId: string,
  stone: Stone,
): Promise<OmokGame> {
  const response = await apiClient.post<OmokGame>(
    `${OMOK_GAMES_PATH}/${gameId}/resign`,
    { stone },
  )
  return response.data
}
