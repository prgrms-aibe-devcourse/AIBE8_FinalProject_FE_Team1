import { useEffect, useState } from 'react'
import { onSessionExpired, reissueAccessToken } from '../../api/client'
import {
  changeNickname as requestNicknameChange,
  changePassword as requestPasswordChange,
  getMyInfo,
  login,
  logout,
  restore,
  withdraw as requestWithdraw,
  type Member,
} from '../../api/member'

// 로그인 상태.
// - checking: 화면을 막 열어 Refresh Token 쿠키로 로그인이 남아 있는지 확인하는 중
// - signedOut: 비로그인
// - signedIn: 로그인 (member에 내 정보)
export type AuthState =
  | { status: 'checking' }
  | { status: 'signedOut' }
  | { status: 'signedIn'; member: Member }

// 로그인 상태와 로그인·로그아웃 함수. Workbench가 한 번 부르고, 메뉴·선택창에 나눠 준다
export function useAuth() {
  // [React] useState: 로그인 상태. 바뀌면 계정·톱니바퀴 메뉴가 다시 그려진다
  const [authState, setAuthState] = useState<AuthState>({ status: 'checking' })

  // [React] useEffect + []: 화면이 처음 그려진 뒤 한 번만 실행된다.
  // Access Token은 새로고침하면 사라지므로, Refresh Token 쿠키가 남아 있으면 다시 받아 로그인 상태로 돌려놓는다
  useEffect(() => {
    // 확인하는 사이에 화면이 사라졌으면 결과를 버린다
    let isCancelled = false
    const restoreSession = async () => {
      try {
        await reissueAccessToken()
        const member = await getMyInfo()
        if (!isCancelled) {
          setAuthState({ status: 'signedIn', member })
        }
      } catch {
        // 쿠키가 없거나 만료됐으면 비로그인으로 시작한다 (처음 온 사람도 여기로 온다)
        if (!isCancelled) {
          setAuthState({ status: 'signedOut' })
        }
      }
    }
    void restoreSession()

    // 쓰는 중에 재발급까지 실패하면(14일 지남, 다른 곳에서 로그아웃) 비로그인으로 바꾼다
    onSessionExpired(() => setAuthState({ status: 'signedOut' }))
    // [React] return 함수: 화면이 사라질 때 실행된다. 등록한 함수를 지운다
    return () => {
      isCancelled = true
      onSessionExpired(undefined)
    }
  }, [])

  // 이메일 로그인 → 내 정보 받기. 실패하면 에러를 그대로 던져 선택창이 메시지를 보여 주게 한다
  const signIn = async (email: string, password: string) => {
    await login(email, password)
    const member = await getMyInfo()
    setAuthState({ status: 'signedIn', member })
  }

  const signOut = async () => {
    // 서버 요청이 실패해도 화면은 로그아웃 상태로 바꾼다 (logout 함수 설명)
    try {
      await logout()
    } finally {
      setAuthState({ status: 'signedOut' })
    }
  }

  // 닉네임 바꾸기 (마이페이지). 성공하면 서버가 돌려준 내 정보로 바꿔 계정 메뉴의 닉네임도 바뀐다.
  // 실패하면 에러를 그대로 던져 마이페이지가 메시지를 보여 주게 한다
  const changeNickname = async (nickname: string) => {
    const member = await requestNicknameChange(nickname)
    setAuthState({ status: 'signedIn', member })
  }

  // 비밀번호 바꾸기 (마이페이지 → Change Password). 성공하면 모든 기기에서 로그아웃되므로 비로그인 상태로 바꾼다.
  // 실패하면 에러를 그대로 던져 비밀번호 변경 창이 메시지를 보여 주게 한다
  const changePassword = async (
    currentPassword: string,
    newPassword: string,
  ) => {
    await requestPasswordChange(currentPassword, newPassword)
    setAuthState({ status: 'signedOut' })
  }

  // 회원 탈퇴 (마이페이지 → Delete Account). 성공하면 비로그인 상태로. 실패하면 에러를 던진다
  // password: 이메일 회원만 넘긴다 (구글 회원은 undefined)
  const withdraw = async (password?: string) => {
    await requestWithdraw(password)
    setAuthState({ status: 'signedOut' })
  }

  // 탈퇴한 지 2주 안인 계정을 되살리고 로그인한다 (로그인 선택창의 Restore Account)
  const restoreAccount = async (email: string, password: string) => {
    await restore(email, password)
    const member = await getMyInfo()
    setAuthState({ status: 'signedIn', member })
  }

  return {
    authState,
    signIn,
    signOut,
    changeNickname,
    changePassword,
    withdraw,
    restoreAccount,
  }
}
