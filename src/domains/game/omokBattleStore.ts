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
  sendOmokMessage,
  toOmokServerMessage,
  type OmokClientMessage,
  type OmokServerMessage,
} from '../../api/omokSocket'

// 오목 대전 연결과 서버가 준 상태를 React 바깥(이 파일)에 둔다 (#172).
// 오목 화면은 탭과 작은 창을 오갈 때마다 새로 그려진다(unmount → mount). 연결을 컴포넌트 안에 두면
// 오갈 때마다 끊겼다 다시 붙고, 서버는 대국 중 연결이 끊긴 것으로 본다. 그래서 연결은 앱이 켜져 있는 동안 여기 하나만 둔다.
// 화면은 useOmokBattle이 useSyncExternalStore로 이 상태를 구독해서 그린다

// 대전 단계
// - idle: 대전을 찾기 전, 또는 매칭 전에 연결이 끊긴 뒤
// - waiting: 연결하고 대기 줄에서 상대를 기다리는 중
// - startingAi: AI 대전(연습)을 눌러 서버가 판을 만들기를 기다리는 중 (아주 잠깐)
// - matched: 판이 있다 (두는 중이거나 끝난 판)
export type OmokBattlePhase = 'idle' | 'waiting' | 'startingAi' | 'matched'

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

const INITIAL_STATE: OmokBattleState = {
  phase: 'idle',
  game: undefined,
  myStone: undefined,
  waitingStartedAt: undefined,
  matchedAt: undefined,
  players: undefined,
  myRecord: undefined,
  errorMessage: '',
}

let state = INITIAL_STATE
let socket: WebSocket | undefined
// 연결하는 중인 요청. 여러 번 눌러도 연결은 하나만 연다
let connecting: Promise<WebSocket> | undefined
// resetOmokBattle 할 때마다 1 오른다. 열던 연결이 그 뒤에 열리면(이전 회원의 연결) 버린다
let connectionGeneration = 0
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
      game: isOlder ? current : message.game,
      errorMessage: '',
    })
    return
  }
  // 두는 중인 줄 알았는데 서버는 대국 중이 아니라고 한다: 판을 놓고 처음 화면에서 새 대전을 찾게 한다
  if (
    message.code === 'OMOK_NOT_PLAYING_EXCEPTION' &&
    state.game?.status === 'PLAYING'
  ) {
    setState({ ...INITIAL_STATE, errorMessage: LOST_GAME_MESSAGE })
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
    // 매칭이나 AI 대전이 거절되면 처음 화면으로 되돌린다
    phase:
      message.code === 'OMOK_ALREADY_PLAYING_EXCEPTION' ||
      state.phase === 'startingAi'
        ? 'idle'
        : state.phase,
    errorMessage: message.message,
  })
}

// 연결이 끊기면(서버 재시작, 네트워크) 대기 중이던 매칭은 서버가 지운다. 처음 화면으로 돌아간다.
// 두는 중이었으면 서버가 3초 동안 기다리므로 그동안 다시 연결해 본다. 연결되면 서버가 RESUMED로 판 전체를 준다 (BE #178).
// 끝난 판은 결과를 볼 수 있게 그대로 둔다
function handleClose() {
  socket = undefined
  if (state.phase === 'waiting' || state.phase === 'startingAi') {
    setState({ ...INITIAL_STATE, errorMessage: LOST_GAME_MESSAGE })
    return
  }
  if (state.game?.status !== 'PLAYING') {
    return
  }
  setState({ errorMessage: RECONNECTING_MESSAGE })
  reconnectUntil(Date.now() + RECONNECT_WAIT_MS, connectionGeneration)
}

// 끊긴 직후에는 네트워크가 아직 돌아오지 않았을 수 있어서, 서버가 기다려 주는 동안 간격을 두고 다시 연결해 본다.
// 그때까지 연결하지 못하면 서버에서는 이미 진 판이라 판을 놓고 처음 화면으로 돌아간다
function reconnectUntil(giveUpAt: number, generation: number) {
  connect().catch(() => {
    // 기다리는 사이 회원이 바뀌었으면(resetOmokBattle) 이미 판을 비웠다
    if (generation !== connectionGeneration) {
      return
    }
    if (Date.now() + RECONNECT_INTERVAL_MS >= giveUpAt) {
      setState({ ...INITIAL_STATE, errorMessage: LOST_GAME_MESSAGE })
      return
    }
    setTimeout(
      () => reconnectUntil(giveUpAt, generation),
      RECONNECT_INTERVAL_MS,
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

// 오목 화면이 열릴 때 부른다. 새로고침 전에 두던 대국이 서버에 있으면, 접속하자마자 RESUMED로 그 판을 받는다.
// 대국이 없으면 서버는 아무것도 보내지 않는다. 로그인하지 않았거나 서버에 닿지 못하면 조용히 넘어간다
// ([대전 찾기]를 누를 때 다시 연결하고 그때 알린다)
export function resumeOmokBattle() {
  connect().catch(() => {})
}

// 대전 찾기. 지금 판을 비워서, 새 판의 BOARD가 MATCHED보다 먼저 와도 받을 수 있게 한다
export function findOmokMatch() {
  setState({
    phase: 'waiting',
    game: undefined,
    myStone: undefined,
    waitingStartedAt: Date.now(),
    matchedAt: undefined,
    players: undefined,
    errorMessage: '',
  })
  void send({ type: 'MATCH' })
}

// AI 대전(연습). 대기 줄에 서지 않고 바로 판이 생긴다. 보던 판을 비워서 새 판의 BOARD를 받을 수 있게 한다
export function startOmokAiGame() {
  setState({
    phase: 'startingAi',
    game: undefined,
    myStone: undefined,
    waitingStartedAt: undefined,
    matchedAt: undefined,
    players: undefined,
    errorMessage: '',
  })
  void send({ type: 'MATCH_AI' })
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

// 내 전적을 다시 받는다. 오목 화면이 열릴 때와 판이 끝날 때 부른다 (useOmokBattle).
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
  // 열던 연결은 기다리지 않는다. 다음 [대전 찾기]가 버려질 연결을 같이 기다리다 실패하지 않게 새로 연다
  connecting = undefined
  if (socket !== undefined) {
    // 일부러 닫는 것이라 "연결이 끊겼습니다"를 띄우지 않는다
    socket.onclose = null
    socket.close()
    socket = undefined
  }
  setState(INITIAL_STATE)
  // 오목 화면이 열려 있으면 바뀐 회원의 전적을 바로 받는다. 닫혀 있으면 화면이 열릴 때 받는다
  if (listeners.size > 0) {
    void loadMyOmokRecord()
  }
}
