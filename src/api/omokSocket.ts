import type { OmokGame, OmokPlayer, Stone } from './game'

// 오목 대전 WebSocket (백엔드 /ws, BE #174~#259). 서버 요청은 src/api/에서만 한다 (CONVENTION.md Frontend 규칙).
// REST와 달리 연결 하나를 열어 두고 양쪽이 아무 때나 메시지를 보낸다. 메시지는 모두 JSON 글자다

// 화면 → 서버
export type OmokClientMessage =
  // 대기 줄에 들어간다. 2명이 모이면 두 사람 모두 MATCHED를 받는다
  | { type: 'MATCH' }
  // AI 대전(연습)을 시작한다. 기다리지 않고 바로 MATCHED를 받는다. 내가 흑이고, 전적·점수에 남지 않는다 (BE #344)
  | { type: 'MATCH_AI' }
  // 대기 줄에서 빠진다. 대기 중이 아니면(이미 매칭됨 포함) 서버는 아무 일도 하지 않는다. 답장은 없다
  | { type: 'CANCEL' }
  // 내 색으로 돌 두기. 판 번호·색은 보내지 않는다 (서버가 회원 번호로 찾는다)
  | { type: 'MOVE'; row: number; col: number }
  // 내가 지고 상대가 이긴다
  | { type: 'RESIGN' }
  // 방금 둔 내 수를 무르자고 상대에게 요청한다 / 받은 요청에 답한다
  | { type: 'UNDO_REQUEST' }
  | { type: 'UNDO_ACCEPT' }
  | { type: 'UNDO_REJECT' }
  // 친구를 대국에 초대한다 (BE #373). 친구가 30초 안에 수락하면 두 사람 모두 MATCHED를 받는다
  | { type: 'INVITE'; friendId: number }
  // 받은 초대에 답한다. friendId는 초대한 친구
  | { type: 'INVITE_ACCEPT'; friendId: number }
  | { type: 'INVITE_REJECT'; friendId: number }
  // 내가 보낸 초대를 거둔다. 초대는 한 번에 하나만 보낼 수 있어 상대를 적지 않는다
  | { type: 'INVITE_CANCEL' }

// 서버가 보내는 오목 에러 코드 (백엔드 ErrorCode의 OMOK_ 구역). 문자열로 비교하는 곳의 오타를 typecheck가 잡는다
export type OmokErrorCode =
  | 'OMOK_GAME_NOT_FOUND_EXCEPTION'
  | 'OMOK_NOT_YOUR_TURN_EXCEPTION'
  | 'OMOK_OUT_OF_BOARD_EXCEPTION'
  | 'OMOK_ALREADY_PLACED_EXCEPTION'
  | 'OMOK_NOTHING_TO_UNDO_EXCEPTION'
  | 'OMOK_ALREADY_PLAYING_EXCEPTION'
  | 'OMOK_ALREADY_WAITING_EXCEPTION'
  | 'OMOK_NOT_PLAYER_EXCEPTION'
  | 'OMOK_NOT_PLAYING_EXCEPTION'
  | 'OMOK_UNDO_ALREADY_REQUESTED_EXCEPTION'
  | 'OMOK_UNDO_NOT_REQUESTED_EXCEPTION'
  | 'OMOK_FRIEND_PLAYING_EXCEPTION'
  | 'OMOK_FRIEND_OFFLINE_EXCEPTION'
  | 'OMOK_ALREADY_INVITED_EXCEPTION'
  | 'OMOK_INVITE_NOT_FOUND_EXCEPTION'
  | 'NOT_FRIEND_EXCEPTION'

// 초대 하나. friendId와 friendNickname은 그 초대의 상대 (보낸 초대면 받은 친구, 받은 초대면 보낸 친구)
export type OmokInvite = {
  friendId: number
  friendNickname: string
  // 이 시각이 지나면 초대가 사라진다 (ISO 시각)
  expiresAt: string
}

// 초대가 판이 되지 못하고 사라진 이유: 거절, 보낸 사람이 취소, 30초 지남, 한쪽이 다른 대국 시작, 한쪽 연결 끊김
export type OmokInviteCloseReason =
  'REJECTED' | 'CANCELED' | 'EXPIRED' | 'PLAYING' | 'DISCONNECTED'

// 같은 회원이 다른 곳에서 접속해 서버가 이 연결을 끊었다는 닫힘 번호 (BE #373)
export const REPLACED_CLOSE_CODE = 4001

// 서버 → 화면
export type OmokServerMessage =
  // 매칭됨. 판은 이때 만들어져 흑의 첫 수 마감(deadline)이 이미 흐른다. 판 모양은 없다 (빈 판, version 0).
  // black, white: 두 대국자의 닉네임과 전적 (이 판을 두기 전 기준, BE #271)
  // friendId: 친구 대국이면 상대의 회원 번호, 아니면 null (BE #373)
  | {
      type: 'MATCHED'
      gameId: string
      stone: Stone
      deadline: string
      black: OmokPlayer
      white: OmokPlayer
      friendId: number | null
    }
  // 판이 바뀌었다 (돌 두기·시간 초과·기권·무르기·연결 끊김). 판 전체가 온다
  | { type: 'BOARD'; game: OmokGame }
  // 대국 중에 다시 접속했다 (새로고침, 연결 끊김). 접속하자마자 나에게만 온다.
  // 내 색, 두 대국자의 닉네임·전적, 판 전체로 화면을 다시 그린다 (BE #178)
  | {
      type: 'RESUMED'
      stone: Stone
      black: OmokPlayer
      white: OmokPlayer
      friendId: number | null
      game: OmokGame
    }
  // 내가 보낸 초대가 친구에게 갔다 / 친구가 나를 초대했다. 다시 접속하면 남은 초대가 다시 온다 (BE #373)
  | ({ type: 'INVITE_SENT' } & OmokInvite)
  | ({ type: 'INVITED' } & OmokInvite)
  // 초대가 사라졌다. friendId는 그 초대의 상대. 수락해서 판이 된 초대는 이 메시지 없이 MATCHED가 온다
  | {
      type: 'INVITE_CLOSED'
      friendId: number
      reason: OmokInviteCloseReason
    }
  // 내 요청이 규칙에 맞지 않았다. 보낸 사람에게만 온다
  | { type: 'ERROR'; code: OmokErrorCode; message: string }

// 접속 주소. 개발은 VITE_API_BASE_URL(http://localhost:8080)을 ws://로 바꾸고,
// 배포는 이 값이 비어 있어 지금 페이지 주소(https://teum.it.kr → wss://)를 쓴다.
// 브라우저 WebSocket은 Authorization 헤더를 붙일 수 없어서 Access Token을 주소에 붙인다 (서버 OmokHandshakeInterceptor가 확인)
function toSocketUrl(accessToken: string) {
  const url = new URL(
    '/ws',
    import.meta.env.VITE_API_BASE_URL || window.location.origin,
  )
  url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:'
  url.searchParams.set('token', accessToken)
  return url.toString()
}

// 연결을 연다. 열리면 resolve, 열리기 전에 실패하면(토큰 거절·서버 꺼짐) reject
export function openOmokSocket(accessToken: string): Promise<WebSocket> {
  return new Promise((resolve, reject) => {
    const socket = new WebSocket(toSocketUrl(accessToken))
    socket.onopen = () => resolve(socket)
    socket.onerror = () => reject(new Error('오목 서버에 연결하지 못했습니다.'))
  })
}

export function sendOmokMessage(socket: WebSocket, message: OmokClientMessage) {
  socket.send(JSON.stringify(message))
}

// 받은 글자를 메시지로 바꾼다. 서버가 보낸 것만 오므로 모양은 type으로만 가른다
export function toOmokServerMessage(data: string): OmokServerMessage {
  return JSON.parse(data) as OmokServerMessage
}
