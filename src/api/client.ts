import axios, { type InternalAxiosRequestConfig } from 'axios'

// 서버 요청은 모두 이 인스턴스로 보낸다. 컴포넌트에서 axios를 직접 쓰지 않는다 (CONVENTION.md Frontend 규칙).
// withCredentials: 서버가 심은 Refresh Token 쿠키(HttpOnly)를 주고받는다. 프론트(5173)와 서버(8080) 주소가 달라서 켜야 한다
export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
  withCredentials: true,
})

// 로그인 API가 돌려주는 값 (POST /api/public/auth/login·reissue·restore)
export type TokenResponse = {
  accessToken: string
}

// 서버가 실패 때 돌려주는 모양 (백엔드 ErrorResponse)
// - code: 에러 이름 (예: LOGIN_FAILED_EXCEPTION). 화면이 경우를 나눌 때 쓴다
// - message: 사용자에게 그대로 보여 줄 한국어 문장
// - errors: 덧붙임 정보. 입력값 검사 실패(INVALID_INPUT_EXCEPTION)면 칸과 이유 (예: { password: "비밀번호는 8~64자..." }),
//   닉네임을 일주일 안에 또 바꾸면 { changeableAt: "2026-12-17T09:42:40" } 처럼 다른 값이 올 수도 있다
export type ErrorResponse = {
  code: string
  message: string
  errors?: Record<string, string>
}

// Access Token은 자바스크립트 변수(메모리)에만 둔다. localStorage에 두면 다른 스크립트가 읽어 갈 수 있다.
// 새로고침하면 사라지므로, 화면이 열릴 때 Refresh Token 쿠키로 다시 받는다 (reissueAccessToken)
let accessToken: string | undefined

export function setAccessToken(token: string | undefined) {
  accessToken = token
}

// 재발급이 실패해 로그인이 풀렸을 때 알려 줄 함수 (useAuth가 등록한다)
let handleSessionExpired: (() => void) | undefined

export function onSessionExpired(handler: (() => void) | undefined) {
  handleSessionExpired = handler
}

// 지금 진행 중인 재발급 요청. 여러 요청이 동시에 401을 받아도 재발급은 한 번만 보낸다.
// 서버는 Refresh Token을 한 번 쓰면 새것으로 바꾸므로(로테이션), 두 번 보내면 두 번째는 실패한다
let reissuePromise: Promise<string> | undefined

// Refresh Token 쿠키로 새 Access Token을 받아 저장한다. 쿠키가 없거나 만료면 실패한다
export function reissueAccessToken(): Promise<string> {
  // ??=: reissuePromise가 비어 있을 때만 새 요청을 보내고, 진행 중이면 그 요청을 같이 기다린다
  reissuePromise ??= apiClient
    .post<TokenResponse>('/api/public/auth/reissue')
    .then((response) => {
      setAccessToken(response.data.accessToken)
      return response.data.accessToken
    })
    .finally(() => {
      reissuePromise = undefined
    })
  return reissuePromise
}

// 요청을 보내기 전에 실행된다: 로그인했으면 Authorization 헤더에 Access Token을 넣는다
apiClient.interceptors.request.use((config) => {
  if (accessToken !== undefined) {
    config.headers.Authorization = `Bearer ${accessToken}`
  }
  return config
})

// 한 번 재발급하고 다시 보낸 요청인지 표시 (같은 요청을 끝없이 다시 보내지 않게)
type RetriableRequest = InternalAxiosRequestConfig & { isRetried?: boolean }

// 응답이 실패했을 때 실행된다: 로그인한 상태에서 401(Access Token 만료, 15분)이면
// Access Token을 다시 받아 같은 요청을 한 번 더 보낸다. 재발급도 실패하면 로그아웃 상태로 바꾼다
apiClient.interceptors.response.use(undefined, async (error: unknown) => {
  if (!axios.isAxiosError(error) || error.config === undefined) {
    throw error
  }
  const request: RetriableRequest = error.config
  // 토큰이 없거나 만료돼서 막힌 401만 재발급한다 (서버 SecurityConfig가 UNAUTHORIZED_EXCEPTION으로 응답).
  // 같은 401이라도 "비밀번호가 틀렸다"(PASSWORD_MISMATCH_EXCEPTION, LOGIN_FAILED_EXCEPTION)는 재발급해도 소용없다
  const isTokenRejected =
    error.response?.status === 401 &&
    toErrorResponse(error)?.code === 'UNAUTHORIZED_EXCEPTION'
  if (!isTokenRejected || accessToken === undefined || request.isRetried) {
    throw error
  }
  request.isRetried = true
  try {
    await reissueAccessToken()
  } catch {
    setAccessToken(undefined)
    handleSessionExpired?.()
    throw error
  }
  // 새 Access Token으로 같은 요청을 다시 보낸다 (위 request 인터셉터가 헤더를 새로 넣는다)
  return apiClient(request)
})

// 실패한 요청에서 화면에 보여 줄 문장을 꺼낸다.
// 입력값 검사 실패면 칸별 이유(errors)의 첫 문장, 아니면 서버 message, 서버에 닿지 못했으면 연결 안내
export function toErrorMessage(error: unknown): string {
  const response = toErrorResponse(error)
  if (response === undefined) {
    return '서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.'
  }
  if (response.code === 'INVALID_INPUT_EXCEPTION') {
    return Object.values(response.errors ?? {})[0] ?? response.message
  }
  return response.message
}

// 실패한 요청의 HTTP 상태 코드 (예: 400). 서버에 닿지 못했으면 undefined
export function toErrorResponseStatus(error: unknown): number | undefined {
  return axios.isAxiosError(error) ? error.response?.status : undefined
}

// 실패한 요청에서 서버의 실패 응답(ErrorResponse)을 꺼낸다. 서버에 닿지 못했으면 undefined
export function toErrorResponse(error: unknown): ErrorResponse | undefined {
  if (!axios.isAxiosError(error)) {
    return undefined
  }
  const data: unknown = error.response?.data
  // 서버가 아닌 곳(개발 서버, 프록시)의 실패는 본문이 JSON이 아닐 수 있어 모양을 확인한다
  if (typeof data === 'object' && data !== null && 'message' in data) {
    return data as ErrorResponse
  }
  return undefined
}
