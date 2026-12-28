import { reissueAccessToken, toErrorResponse } from '../../api/client'
import {
  getMyOmokRecord,
  type MyOmokRecord,
  type OmokGame,
  type OmokPlayer,
  type Position,
  type Stone,
} from '../../api/game'
import {
  openOmokSocket,
  REPLACED_CLOSE_CODE,
  sendOmokMessage,
  toOmokServerMessage,
  type OmokClientMessage,
  type OmokInvite,
  type OmokInviteCloseReason,
  type OmokServerMessage,
} from '../../api/omokSocket'

// 오목 대전 연결과 서버가 준 상태를 React 바깥(이 파일)에 둔다 (#172).
// 오목 화면은 탭과 작은 창을 오갈 때마다 새로 그려진다(unmount → mount). 연결을 컴포넌트 안에 두면
// 오갈 때마다 끊겼다 다시 붙고, 서버는 대국 중 연결이 끊긴 것으로 본다. 그래서 연결은 앱이 켜져 있는 동안 여기 하나만 둔다.
// 화면은 useOmokBattle이 useSyncExternalStore로 이 상태를 구독해서 그린다.
// 로그인하면 바로 연결해서, 오목 화면을 열지 않아도 친구의 초대를 받는다 (#248)

// 대전 단계
// - idle: 대전을 찾기 전, 또는 매칭 전에 연결이 끊긴 뒤
// - waiting: 연결하고 대기 줄에서 상대를 기다리는 중
// - startingAi: AI 대전(연습)을 눌러 서버가 판을 만들기를 기다리는 중 (아주 잠깐)
// - inviting: 친구를 초대하고 답을 기다리는 중
// - matched: 판이 있다 (두는 중이거나 끝난 판)
export type OmokBattlePhase =
  'idle' | 'waiting' | 'startingAi' | 'inviting' | 'matched'

// 이 화면이 서버에 연결하지 않는 이유
// - tab: 같은 브라우저의 다른 탭이 연결을 쓰고 있다. 그 탭을 닫으면 이 탭이 이어받는다
// - device: 다른 브라우저나 기기에서 접속해 서버가 이 연결을 끊었다
export type OmokConnectedElsewhere = 'tab' | 'device'

export type OmokBattleState = {
  phase: OmokBattlePhase
  // 지금 보고 있는 판. 매칭 직후에는 빈 판(version 0)을 직접 만든다
  game: OmokGame | undefined
  // 서버가 정해 준 내 색. 매칭 전에는 undefined
  myStone: Stone | undefined
  // [대전 찾기]를 누른 시각과 매칭된 시각 (Date.now). 매칭 화면의 "00:12"를 센다
  waitingStartedAt: number | undefined
  matchedAt: number | undefined
  // 이 판 두 대국자의 닉네임과 전적 (MATCHED에 온다). 매칭 전에는 undefined
  players: Record<Stone, OmokPlayer> | undefined
  // 친구 대국이면 상대의 회원 번호. 랜덤 매칭·AI 대전이면 undefined
  opponentFriendId: number | undefined
  // 내가 보낸 초대. 서버가 친구에게 전했을 때 생긴다
  sentInvite: OmokInvite | undefined
  // 친구들이 나에게 보낸, 아직 답하지 않은 초대
  receivedInvites: OmokInvite[]
  // 초대가 사라진 이유를 알리는 문장. id는 같은 문장이 또 와도 새 알림으로 보게 한다
  inviteNotice: { id: number; message: string } | undefined
  connectedElsewhere: OmokConnectedElsewhere | undefined
  // 로그인한 회원이 바뀔 때마다 1 오른다. 오목 화면이 이 값을 보고 전적을 다시 받는다
  memberGeneration: number
  // 내 닉네임·전적·최근 대국. 비로그인이거나 받기 전이면 undefined
  myRecord: MyOmokRecord | undefined
  // 판 아래에 보여 줄 문장 (서버 ERROR, 연결 실패, 다시 연결하는 중)
  errorMessage: string
}

const BOARD_SIZE = 15
// 화면이 들고 있는 판이 서버에서는 이미 끝났거나(끊긴 사이 끝남, 서버 재시작) 연결이 끊겼을 때 보여 줄 문장
const LOST_GAME_MESSAGE =
  '대국이 끝났거나 연결이 끊겼습니다. 새 대전을 찾아 주세요.'
// 두는 중에 연결이 끊겨 다시 연결하는 동안 보여 줄 문장
const RECONNECTING_MESSAGE = '연결이 끊겨 다시 연결하는 중입니다.'
// 서버는 두는 중에 끊긴 사람을 3초 동안 기다린다 (BE #302 OmokGame.RECONNECT_TIME). 그동안 이 간격으로 다시 연결해 본다
const RECONNECT_WAIT_MS = 3_000
const RECONNECT_INTERVAL_MS = 1_000
// 두는 중이 아닐 때는 실패할 때마다 간격을 두 배로 늘린다. 서버가 오래 꺼져 있어도 요청이 몰리지 않는다
const MAX_RECONNECT_INTERVAL_MS = 30_000
// 같은 브라우저에서 한 탭만 연결하게 하는 잠금의 이름
const CONNECTION_LOCK_NAME = 'teum.omok.connection'

// 판이 없는 처음 화면. 새 대전을 찾거나 판을 놓을 때 이 값으로 되돌린다 (전적·받은 초대는 그대로 둔다)
const NO_GAME_STATE = {
  phase: 'idle',
  game: undefined,
  myStone: undefined,
  waitingStartedAt: undefined,
  matchedAt: undefined,
  players: undefined,
  opponentFriendId: undefined,
  sentInvite: undefined,
  errorMessage: '',
} satisfies Partial<OmokBattleState>

const INITIAL_STATE: OmokBattleState = {
  ...NO_GAME_STATE,
  receivedInvites: [],
  inviteNotice: undefined,
  connectedElsewhere: undefined,
  memberGeneration: 0,
  myRecord: undefined,
}

let state = INITIAL_STATE
let socket: WebSocket | undefined
// 연결하는 중인 요청. 여러 번 눌러도 연결은 하나만 연다
let connecting: Promise<WebSocket> | undefined
// resetOmokBattle 할 때마다 1 오른다. 열던 연결이 그 뒤에 열리면(이전 회원의 연결) 버린다
let connectionGeneration = 0
// 연결을 지키는 일을 그만두게 하는 스위치. 회원이 바뀌면 눌러서 탭 잠금을 놓는다
let connectionAbort: AbortController | undefined
const listeners = new Set<() => void>()

// 상태를 바꾸고 구독한 화면에 알린다. 객체를 새로 만들어야 React가 바뀐 것을 안다
function setState(next: Partial<OmokBattleState>) {
  state = { ...state, ...next }
  listeners.forEach((listener) => listener())
}

// [React] useSyncExternalStore가 부르는 두 함수: 구독(바뀌면 알려 줘)과 지금 값 읽기
export function subscribeOmokBattle(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function getOmokBattleState() {
  return state
}

// 빈 판. 매칭 직후에는 서버가 만든 판과 같다 (흑 차례, 마감은 MATCHED에 온 값, version 0)
function toEmptyGame(gameId: string, deadline: string | null): OmokGame {
  return {
    id: gameId,
    size: BOARD_SIZE,
    board: Array.from({ length: BOARD_SIZE }, () =>
      Array<Stone | null>(BOARD_SIZE).fill(null),
    ),
    turn: 'BLACK',
    status: 'PLAYING',
    lastMove: null,
    moves: [],
    winLine: [],
    resigned: false,
    deadline,
    timedOut: false,
    version: 0,
    undoRequestedBy: null,
    undoRejected: false,
    reconnectDeadlines: {},
    disconnected: false,
  }
}

// 대전 찾기 전·매칭 중에 카드 뒤로 보여 줄 빈 판 (둘 수 없다)
export const LOBBY_GAME = toEmptyGame('', null)

// 받은 판을 쓸지 정한다 (BE #259). 편지 두 개의 도착 순서가 바뀌면 옛 판이 늦게 온다.
// - 같은 판이면 가진 것보다 version이 클 때만 쓴다
// - 다른 판이면 지금 판이 없을 때(새 대전을 찾는 중)만 쓴다. 끝난 옛 판이 늦게 와도 새 판을 덮지 않는다
function isNewer(game: OmokGame) {
  const current = state.game
  if (current === undefined) {
    return true
  }
  return current.id === game.id && game.version > current.version
}

// 사라진 초대를 알리는 문장. 보낸 초대와 받은 초대에 같은 문장을 쓴다
const INVITE_CLOSED_TEXT: Record<OmokInviteCloseReason, string> = {
  REJECTED: '님이 초대를 거절했습니다.',
  CANCELED: '님이 초대를 취소했습니다.',
  EXPIRED: '님과의 초대가 30초가 지나 사라졌습니다.',
  PLAYING: '님과의 초대가 다른 대국이 시작되어 사라졌습니다.',
  DISCONNECTED: '님의 연결이 끊겨 초대가 사라졌습니다.',
}

// 내가 거절하거나 취소한 초대는 누를 때 이미 지웠으므로 여기서 찾지 못하고, 알리지도 않는다
function handleInviteClosed(friendId: number, reason: OmokInviteCloseReason) {
  const isSent = state.sentInvite?.friendId === friendId
  const closed = isSent
    ? state.sentInvite
    : state.receivedInvites.find((invite) => invite.friendId === friendId)
  if (closed === undefined) {
    return
  }
  setState({
    ...(isSent
      ? { phase: 'idle', sentInvite: undefined }
      : { receivedInvites: withoutInviteFrom(friendId) }),
    inviteNotice: {
      id: Date.now(),
      message: `${closed.friendNickname} ${INVITE_CLOSED_TEXT[reason]}`,
    },
  })
}

function withoutInviteFrom(friendId: number) {
  return state.receivedInvites.filter((invite) => invite.friendId !== friendId)
}

function handleMessage(message: OmokServerMessage) {
  if (message.type === 'MATCHED') {
    // 내 연결이 느리면 상대의 첫 수(BOARD)가 MATCHED보다 먼저 온다. 그때는 받은 판을 두고 색만 받는다
    const hasNewerBoard =
      state.game?.id === message.gameId && state.game.version > 0
    setState({
      phase: 'matched',
      myStone: message.stone,
      // AI 대전은 상대를 찾은 것이 아니라서 매칭 시각을 두지 않는다. "상대를 찾았습니다" 없이 바로 판이 보인다
      matchedAt: state.phase === 'startingAi' ? undefined : Date.now(),
      players: { BLACK: message.black, WHITE: message.white },
      opponentFriendId: message.friendId ?? undefined,
      // 대국이 시작되면 서버가 내 초대를 모두 지운다
      sentInvite: undefined,
      receivedInvites: [],
      game: hasNewerBoard
        ? state.game
        : toEmptyGame(message.gameId, message.deadline),
      errorMessage: '',
    })
    return
  }
  if (message.type === 'BOARD') {
    if (isNewer(message.game)) {
      setState({ phase: 'matched', game: message.game, errorMessage: '' })
    }
    return
  }
  // 다시 접속하면 서버가 판 전체를 준다. 내 색과 두 대국자를 받고, 판은 받은 것으로 이어서 둔다.
  // 서버는 판(BOARD)을 먼저 보내고, 그사이 상대가 두면 RESUMED의 판이 가진 판보다 옛것일 수 있다. 그때는 가진 판을 둔다
  if (message.type === 'RESUMED') {
    const current = state.game
    const isOlder =
      current?.id === message.game.id && message.game.version < current.version
    setState({
      phase: 'matched',
      myStone: message.stone,
      players: { BLACK: message.black, WHITE: message.white },
      opponentFriendId: message.friendId ?? undefined,
      game: isOlder ? current : message.game,
      errorMessage: '',
    })
    return
  }
  if (message.type === 'INVITE_SENT') {
    setState({ phase: 'inviting', sentInvite: message, errorMessage: '' })
    return
  }
  if (message.type === 'INVITED') {
    setState({
      receivedInvites: [...withoutInviteFrom(message.friendId), message],
    })
    return
  }
  if (message.type === 'INVITE_CLOSED') {
    handleInviteClosed(message.friendId, message.reason)
    return
  }
  // 두는 중인 줄 알았는데 서버는 대국 중이 아니라고 한다: 판을 놓고 처음 화면에서 새 대전을 찾게 한다
  if (
    message.code === 'OMOK_NOT_PLAYING_EXCEPTION' &&
    state.game?.status === 'PLAYING'
  ) {
    setState({ ...NO_GAME_STATE, errorMessage: LOST_GAME_MESSAGE })
    return
  }
  // 대국 중에 [대전 찾기]를 눌렀다. 접속하자마자 온 RESUMED로 그 판을 이미 보고 있으니 알릴 것이 없다
  if (
    message.code === 'OMOK_ALREADY_PLAYING_EXCEPTION' &&
    state.game?.status === 'PLAYING'
  ) {
    return
  }
  setState({
    // 매칭·AI 대전·초대가 거절되면 처음 화면으로 되돌린다. 이미 전해진 초대(sentInvite)는 계속 기다린다
    phase:
      message.code === 'OMOK_ALREADY_PLAYING_EXCEPTION' ||
      state.phase === 'startingAi' ||
      (state.phase === 'inviting' && state.sentInvite === undefined)
        ? 'idle'
        : state.phase,
    errorMessage: message.message,
  })
}

// 연결이 끊기면(서버 재시작, 네트워크) 대기 중이던 매칭과 초대는 서버가 지운다. 처음 화면으로 돌아간다.
// 두는 중이었으면 서버가 3초 동안 기다리고, 그 안에 연결되면 RESUMED로 판 전체를 준다 (BE #178).
// 끝난 판은 결과를 볼 수 있게 그대로 둔다
function handleClose(event: CloseEvent) {
  socket = undefined
  // 다시 연결하면 이번에는 저쪽이 끊긴다. 두 화면이 서로를 계속 끊지 않게 여기서 멈춘다
  if (event.code === REPLACED_CLOSE_CODE) {
    setState({
      ...NO_GAME_STATE,
      receivedInvites: [],
      connectedElsewhere: 'device',
    })
    return
  }
  setState({ receivedInvites: [] })
  if (state.game?.status === 'PLAYING') {
    setState({ errorMessage: RECONNECTING_MESSAGE })
  } else if (state.phase !== 'idle' && state.phase !== 'matched') {
    setState({ ...NO_GAME_STATE, errorMessage: LOST_GAME_MESSAGE })
  }
  keepConnected(Date.now() + RECONNECT_WAIT_MS)
}

// 연결될 때까지 간격을 두고 다시 연결해 본다. 끊긴 직후에는 네트워크가 아직 돌아오지 않았을 수 있다.
// loseGameAt까지 연결하지 못하면 두던 판은 서버에서 이미 진 판이라 놓는다. 그 뒤에도 초대를 받으려고 계속 연결해 본다
function keepConnected(loseGameAt: number, intervalMs = RECONNECT_INTERVAL_MS) {
  const generation = connectionGeneration
  connect().catch((error: unknown) => {
    // 기다리는 사이 회원이 바뀌었으면(resetOmokBattle) 이미 판을 비웠다
    if (generation !== connectionGeneration) {
      return
    }
    if (
      state.game?.status === 'PLAYING' &&
      Date.now() + RECONNECT_INTERVAL_MS >= loseGameAt
    ) {
      setState({ ...NO_GAME_STATE, errorMessage: LOST_GAME_MESSAGE })
    }
    // 서버가 재발급을 거절했으면 로그인이 풀린 것이다. 다시 로그인할 때 연결한다
    if (toErrorResponse(error) !== undefined) {
      return
    }
    const isPlaying = state.game?.status === 'PLAYING'
    setTimeout(
      () => {
        if (generation === connectionGeneration) {
          keepConnected(
            loseGameAt,
            isPlaying
              ? RECONNECT_INTERVAL_MS
              : Math.min(intervalMs * 2, MAX_RECONNECT_INTERVAL_MS),
          )
        }
      },
      isPlaying ? RECONNECT_INTERVAL_MS : intervalMs,
    )
  })
}

// 연결이 없으면 연다. Access Token은 15분이라, 열기 직전에 새로 받아 접속 때 거절되지 않게 한다.
// 로그인하지 않았으면 재발급이 실패한다 (Refresh Token 쿠키 없음)
async function connect(): Promise<WebSocket> {
  if (socket !== undefined) {
    return socket
  }
  connecting ??= (async () => {
    const generation = connectionGeneration
    const accessToken = await reissueAccessToken()
    const opened = await openOmokSocket(accessToken)
    if (generation !== connectionGeneration) {
      opened.close()
      throw new Error('회원이 바뀌어 연결을 버렸습니다.')
    }
    opened.onmessage = (event: MessageEvent<string>) =>
      handleMessage(toOmokServerMessage(event.data))
    opened.onclose = handleClose
    socket = opened
    return opened
  })().finally(() => {
    connecting = undefined
  })
  return connecting
}

async function send(message: OmokClientMessage) {
  const generation = connectionGeneration
  try {
    sendOmokMessage(await connect(), message)
  } catch (error) {
    // 기다리는 사이 회원이 바뀌어 일부러 버린 연결이면 알릴 것이 없다
    if (generation !== connectionGeneration) {
      return
    }
    // 서버가 재발급을 거절했으면(실패 응답이 있음) 로그인하지 않은 것이다. 응답이 없으면 서버에 닿지 못한 것
    setState({
      phase: state.game === undefined ? 'idle' : 'matched',
      errorMessage:
        toErrorResponse(error) !== undefined
          ? '로그인하면 대전할 수 있습니다.'
          : '오목 서버에 연결하지 못했습니다.',
    })
  }
}

// 로그인하면 부른다 (Workbench). 이 브라우저에서 먼저 연 탭 하나만 서버에 연결하고 로그아웃할 때까지 지킨다.
// 서버는 회원마다 연결을 하나만 두고 나중 연결을 남긴다 (BE #373). 탭마다 연결하면 새 탭을 여는 것만으로 두던 대국이 끊긴다.
// 새로고침 전에 두던 대국이 서버에 있으면 접속하자마자 RESUMED로 그 판을 받는다
export async function startOmokConnection() {
  const abort = new AbortController()
  connectionAbort = abort
  const { signal } = abort
  let isLockHeld = false

  // Web Locks: 같은 이름의 잠금은 브라우저 전체에서 한 탭만 갖는다. 함수가 돌려준 Promise가 끝날 때까지 갖고 있고,
  // 탭을 닫으면 브라우저가 놓아 준다. 그러면 기다리던 다음 탭의 함수가 실행된다
  navigator.locks
    .request(CONNECTION_LOCK_NAME, { signal }, () => {
      if (signal.aborted) {
        return
      }
      isLockHeld = true
      setState({ connectedElsewhere: undefined })
      keepConnected(Date.now())
      return new Promise<void>((release) => {
        signal.addEventListener('abort', () => release())
      })
    })
    .catch((error: unknown) => {
      // 기다리다가 회원이 바뀌어 그만둔 것은 실패가 아니다
      if (!signal.aborted) {
        throw error
      }
    })

  // 잠금 요청은 순서대로 처리된다. 그 뒤에 보낸 조회가 끝나도록 잠금을 받지 못했으면 다른 탭이 갖고 있는 것이다
  await navigator.locks.query()
  if (!isLockHeld && !signal.aborted) {
    setState({ connectedElsewhere: 'tab' })
  }
}

// 대전 찾기. 지금 판을 비워서, 새 판의 BOARD가 MATCHED보다 먼저 와도 받을 수 있게 한다
export function findOmokMatch() {
  setState({
    ...NO_GAME_STATE,
    phase: 'waiting',
    waitingStartedAt: Date.now(),
  })
  void send({ type: 'MATCH' })
}

// AI 대전(연습). 대기 줄에 서지 않고 바로 판이 생긴다. 보던 판을 비워서 새 판의 BOARD를 받을 수 있게 한다
export function startOmokAiGame() {
  setState({ ...NO_GAME_STATE, phase: 'startingAi' })
  void send({ type: 'MATCH_AI' })
}

// 친구를 초대한다. 전해지면 INVITE_SENT, 친구가 접속해 있지 않거나 대국 중이면 ERROR가 온다
export function inviteOmokFriend(friendId: number) {
  setState({ ...NO_GAME_STATE, phase: 'inviting' })
  void send({ type: 'INVITE', friendId })
}

export function cancelOmokInvite() {
  setState({ phase: 'idle', sentInvite: undefined })
  void send({ type: 'INVITE_CANCEL' })
}

// 받은 초대를 수락한다. 끝난 판을 보고 있었으면 놓아서, 새 판의 BOARD가 MATCHED보다 먼저 와도 받을 수 있게 한다
export function acceptOmokInvite(friendId: number) {
  setState({
    ...(state.phase === 'matched' ? NO_GAME_STATE : {}),
    receivedInvites: withoutInviteFrom(friendId),
  })
  void send({ type: 'INVITE_ACCEPT', friendId })
}

export function rejectOmokInvite(friendId: number) {
  setState({ receivedInvites: withoutInviteFrom(friendId) })
  void send({ type: 'INVITE_REJECT', friendId })
}

export function closeOmokInviteNotice() {
  setState({ inviteNotice: undefined })
}

// 끝난 판을 놓고 처음 화면(대국 상대 찾기, 친구 초대)으로 돌아간다
export function leaveOmokGame() {
  setState(NO_GAME_STATE)
}

// 매칭 취소. 화면은 바로 처음 카드로 돌아간다.
// 취소가 닿기 직전에 이미 매칭됐으면 서버는 그 판을 대국 중으로 보고, 이어서 오는 MATCHED로 그 판이 보인다
export function cancelOmokMatch() {
  if (state.phase !== 'waiting') {
    return
  }
  setState({ phase: 'idle', waitingStartedAt: undefined, errorMessage: '' })
  void send({ type: 'CANCEL' })
}

export function placeOmokStone({ row, col }: Position) {
  void send({ type: 'MOVE', row, col })
}

export function resignOmokGame() {
  void send({ type: 'RESIGN' })
}

export function requestOmokUndo() {
  void send({ type: 'UNDO_REQUEST' })
}

export function acceptOmokUndo() {
  void send({ type: 'UNDO_ACCEPT' })
}

export function rejectOmokUndo() {
  void send({ type: 'UNDO_REJECT' })
}

// 내 전적을 다시 받는다. 오목 화면이 열릴 때, 회원이 바뀔 때, 판이 끝날 때 부른다 (useOmokBattle).
// 비로그인이면 서버가 401을 줘서 undefined로 둔다. 받는 사이 회원이 바뀌었으면(resetOmokBattle) 결과를 버린다
export async function loadMyOmokRecord() {
  const generation = connectionGeneration
  try {
    const myRecord = await getMyOmokRecord()
    if (generation === connectionGeneration) {
      setState({ myRecord })
    }
  } catch {
    if (generation === connectionGeneration) {
      setState({ myRecord: undefined })
    }
  }
}

// 로그인한 회원이 바뀌면(로그아웃·다른 계정·탈퇴) 부른다. 서버는 접속할 때만 회원을 확인해서,
// 연결을 열어 두면 다음 사람이 이전 회원으로 두게 된다. 연결을 닫고 판을 비운다
export function resetOmokBattle() {
  connectionGeneration++
  connectionAbort?.abort()
  // 열던 연결은 기다리지 않는다. 다음 [대전 찾기]가 버려질 연결을 같이 기다리다 실패하지 않게 새로 연다
  connecting = undefined
  if (socket !== undefined) {
    // 일부러 닫는 것이라 "연결이 끊겼습니다"를 띄우지 않는다
    socket.onclose = null
    socket.close()
    socket = undefined
  }
  setState({ ...INITIAL_STATE, memberGeneration: connectionGeneration })
}
