import { apiClient, setAccessToken, type TokenResponse } from './client'

// 회원 정보 (백엔드 MemberResponse, GET /api/members/me)
export type Member = {
  id: number
  email: string
  nickname: string
  // 친구 추가에 쓰는 내 코드 (FRIEND-01)
  friendCode: string
  role: 'USER' | 'ADMIN'
  // 가입 방식 (BE #119). 구글 회원은 비밀번호가 없다
  signInMethod: SignInMethod
}

export type SignInMethod = 'EMAIL' | 'GOOGLE'

// 화면에 보이는 가입 방식 이름 (계정 메뉴 '닉네임 (Google)', 마이페이지 Email 항목)
export const SIGN_IN_METHOD_LABELS: Record<SignInMethod, string> = {
  EMAIL: 'Email',
  GOOGLE: 'Google',
}

// POST /api/public/auth/login (USER-02).
// 성공하면 Access Token은 메모리에 저장하고, Refresh Token은 서버가 HttpOnly 쿠키로 심는다
export async function login(email: string, password: string): Promise<void> {
  const response = await apiClient.post<TokenResponse>(
    '/api/public/auth/login',
    { email, password },
  )
  setAccessToken(response.data.accessToken)
}

// POST /api/public/auth/logout (USER-04). 서버의 Refresh Token을 지우고 쿠키도 지운다.
// 서버 요청이 실패해도 이 화면에서는 로그아웃한 것으로 친다
export async function logout(): Promise<void> {
  try {
    await apiClient.post('/api/public/auth/logout')
  } finally {
    setAccessToken(undefined)
  }
}

// GET /api/members/me (PRIV-02). 로그인한 내 정보
export async function getMyInfo(): Promise<Member> {
  const response = await apiClient.get<Member>('/api/members/me')
  return response.data
}

// 중복 확인 응답. available이 false면 이미 쓰는 값이다
type AvailabilityResponse = {
  available: boolean
}

// GET /api/public/auth/check-email?email= (USER-01). 가입할 수 있는 이메일인지.
// 형식이 틀리면 서버가 400과 이유("올바른 이메일 형식으로 입력해 주세요.")를 돌려준다
export async function checkEmailAvailable(email: string): Promise<boolean> {
  const response = await apiClient.get<AvailabilityResponse>(
    '/api/public/auth/check-email',
    { params: { email } },
  )
  return response.data.available
}

// GET /api/public/auth/check-nickname?nickname= (USER-01). 쓸 수 있는 닉네임인지
export async function checkNicknameAvailable(
  nickname: string,
): Promise<boolean> {
  const response = await apiClient.get<AvailabilityResponse>(
    '/api/public/auth/check-nickname',
    { params: { nickname } },
  )
  return response.data.available
}

// 회원가입에 보내는 값 (백엔드 SignupRequest)
export type SignupRequest = {
  email: string
  password: string
  nickname: string
}

// POST /api/public/auth/signup (USER-01). 가입만 하고 로그인은 하지 않는다 (가입 뒤 다시 로그인)
export async function signup(request: SignupRequest): Promise<Member> {
  const response = await apiClient.post<Member>(
    '/api/public/auth/signup',
    request,
  )
  return response.data
}

// PATCH /api/members/me/nickname (PRIV-02). 바꾼 내 정보를 돌려준다.
// 일주일 안에 또 바꾸면 429 "닉네임은 일주일에 한 번만 바꿀 수 있습니다."
export async function changeNickname(nickname: string): Promise<Member> {
  const response = await apiClient.patch<Member>('/api/members/me/nickname', {
    nickname,
  })
  return response.data
}

// PATCH /api/members/me/password. 비밀번호 바꾸기 (이메일 회원만).
// 현재 비밀번호가 틀리면 401 "비밀번호가 올바르지 않습니다."
// 성공하면 서버가 모든 기기의 Refresh Token을 지우므로 여기서도 Access Token을 지운다
export async function changePassword(
  currentPassword: string,
  newPassword: string,
): Promise<void> {
  await apiClient.patch('/api/members/me/password', {
    currentPassword,
    newPassword,
  })
  setAccessToken(undefined)
}

// DELETE /api/members/me (PRIV-04). 회원 탈퇴. 2주 안에는 복구할 수 있다.
// 이메일 가입 회원은 비밀번호를 같이 보낸다 (틀리면 401 "비밀번호가 올바르지 않습니다.").
// 구글 회원은 비밀번호가 없어 password 없이 부르면 본문 없이 보낸다
export async function withdraw(password?: string): Promise<void> {
  await apiClient.delete('/api/members/me', {
    data: password === undefined ? undefined : { password },
  })
  setAccessToken(undefined)
}

// POST /api/public/auth/restore (PRIV-04). 탈퇴한 지 2주 안이면 탈퇴를 취소하고 바로 로그인한다
export async function restore(email: string, password: string): Promise<void> {
  const response = await apiClient.post<TokenResponse>(
    '/api/public/auth/restore',
    { email, password },
  )
  setAccessToken(response.data.accessToken)
}

// 구글 로그인 시작 주소 (USER-03). axios 요청이 아니라 브라우저가 이 주소로 페이지를 이동해야 한다.
// 백엔드가 구글 로그인 화면으로 보내고, 끝나면 Refresh Token 쿠키를 심은 채 프론트 /oauth2/callback 으로 돌려보낸다
export const GOOGLE_LOGIN_URL = `${import.meta.env.VITE_API_BASE_URL}/oauth2/authorization/google`
