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

// 오목 판 전체 (백엔드 OmokGameResponse). 대전 WebSocket의 BOARD 메시지에 담겨 온다 (omokSocket.ts).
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
  // 지금 차례인 사람이 이 시각까지 둬야 한다 (ISO 문자열, UTC). 끝난 판은 null (BE #177)
  deadline: string | null
  // 같은 사람이 3번 연속 시간을 넘겨 끝났는지 ("승리"와 "시간승" 구분)
  timedOut: boolean
  // 판 버전. 판이 바뀔 때마다 1씩 오른다. 같은 판(id) 안에서만 비교하고, 새 판은 0부터 센다 (BE #259)
  version: number
  // 무르기를 요청한 색. 요청이 없으면 null (BE #257)
  undoRequestedBy: Stone | null
  // 마지막 수에 대한 무르기가 이미 거절됐는지. true면 그 수로는 다시 요청할 수 없다 (새 수가 놓이면 false)
  undoRejected: boolean
  // 연결이 끊긴 색 → 이 시각까지 다시 접속하지 않으면 진다 (ISO 문자열, UTC). 끊긴 사람이 없거나 끝난 판은 빈 객체 (BE #178)
  reconnectDeadlines: Partial<Record<Stone, string>>
  // 연결이 끊긴 사람이 다시 접속하지 않아 끝났는지 ("승리"와 "연결 끊김승" 구분)
  disconnected: boolean
}

// 점수로 정하는 티어(칭호) (백엔드 OmokTier, BE #303). 개발자 직급 이름이다. 화면에 보일 이름은 domains/game/omokTier.ts
export type OmokTier =
  'INTERN' | 'JUNIOR' | 'MID' | 'SENIOR' | 'STAFF' | 'PRINCIPAL'

// 대국자 한 사람의 닉네임과 전적·점수·티어·연승 (백엔드 GamePlayerResponse, BE #271 · #303). 탈퇴한 회원이면 nickname이 null
export type OmokPlayer = {
  nickname: string | null
  // 1000점에서 시작, 승 +20 · 패 -15 · 무 0 (0 밑으로 안 내려간다)
  score: number
  tier: OmokTier
  wins: number
  losses: number
  draws: number
  // 지금 연승. 지면 0, 무승부는 그대로
  winStreak: number
  // 지금까지 가장 긴 연승
  bestWinStreak: number
}

// 내 입장에서 본 한 판의 결과
export type OmokResult = 'WIN' | 'LOSS' | 'DRAW'

// 최근 대국 한 판
export type RecentOmokGame = {
  gameId: string
  // 탈퇴한 상대면 null
  opponentNickname: string | null
  result: OmokResult
  moveCount: number
  // 판이 끝난 시각 (한국 시간, 예: 2026-12-21T18:30:00)
  endedAt: string
}

// 내 전적 (백엔드 MyGameRecordResponse)
export type MyOmokRecord = {
  me: OmokPlayer
  // 최근 것부터 최대 5판
  recentGames: RecentOmokGame[]
}

// GET /api/games/records/me (BE #271). 로그인해야 한다 (비로그인이면 401)
export async function getMyOmokRecord(): Promise<MyOmokRecord> {
  const response = await apiClient.get<MyOmokRecord>('/api/games/records/me')
  return response.data
}

// 랭킹 한 줄 (백엔드 OmokRankingResponse.Ranker, BE #281)
export type OmokRanker = {
  // 전체 랭킹에서의 순위. 닉네임으로 찾아도 전체 순위 그대로 온다
  rank: number
  nickname: string
  score: number
  tier: OmokTier
  wins: number
  losses: number
  draws: number
  // 승 ÷ (승+패+무)를 백분율로, 소수 첫째 자리까지. 예) 66.7
  winRate: number
  // 지금 연승
  winStreak: number
}

// 랭킹 한 쪽 (20명). hasNext면 다음 쪽(page + 1)이 있다
export type OmokRanking = {
  rankers: OmokRanker[]
  hasNext: boolean
}

// GET /api/games/records/ranking (BE #281). 로그인해야 한다 (비로그인이면 401).
// 순서는 서버가 정한다: 점수 > 승 수 > 승률 > 그 승 수에 먼저 오른 사람 (BE #303). 탈퇴한 회원은 서버가 뺀다.
// nickname을 주면 닉네임에 그 글자가 들어간 회원만 온다. page는 0부터
export async function getOmokRanking(
  nickname: string,
  page: number,
): Promise<OmokRanking> {
  const response = await apiClient.get<OmokRanking>(
    '/api/games/records/ranking',
    // 검색어가 비었으면 보내지 않는다 (전체 랭킹)
    { params: { nickname: nickname === '' ? undefined : nickname, page } },
  )
  return response.data
}

// 친구 한 명과 둔 친구 대국의 상대 전적 (백엔드 FriendOmokRecordResponse). 승·패는 나를 기준으로 센다
export type FriendOmokRecord = {
  friendId: number
  winCount: number
  loseCount: number
  drawCount: number
}

// GET /api/games/records/friends (BE #373). 로그인해야 한다 (비로그인이면 401).
// 친구 대국을 한 번이라도 둔 상대만 온다. 지금은 친구가 아닌 회원도 들어 있어 친구 목록과 맞춰 쓴다
export async function getFriendOmokRecords(): Promise<FriendOmokRecord[]> {
  const response = await apiClient.get<FriendOmokRecord[]>(
    '/api/games/records/friends',
  )
  return response.data
}
