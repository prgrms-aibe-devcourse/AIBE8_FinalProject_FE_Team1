import { useState } from 'react'
import { toErrorMessage, toErrorResponse } from '../../api/client'
import type { QuickInputStep } from '../../vscode/quickInputStep'
import { GOOGLE_LOGIN_ERROR_MESSAGE, startGoogleLogin } from './googleLogin'

// 로그인 선택창의 단계 (와이어프레임 P-11)
// - choose: 로그인 방법 고르기 (이메일 / Google / 회원가입)
// - email: 이메일 입력 (1/2)
// - password: 비밀번호 입력 (2/2)
// - restore: 탈퇴한 지 2주 안인 계정으로 로그인했을 때 복구할지 묻기
type SignInStage = 'choose' | 'email' | 'password' | 'restore'

type SignInFlowOptions = {
  // 이메일·비밀번호로 로그인하는 함수 (useAuth의 signIn). 실패하면 에러를 던진다
  signIn: (email: string, password: string) => Promise<void>
  // 탈퇴한 계정을 되살리고 로그인하는 함수 (useAuth의 restoreAccount)
  restoreAccount: (email: string, password: string) => Promise<void>
  // 방법 고르기의 Sign Up → 회원가입 선택창으로
  onSignUp: () => void
}

// 로그인 선택창의 흐름. 지금 단계(step)를 만들어 주면 화면(QuickInput)이 그 단계를 그린다
export function useSignInFlow({
  signIn,
  restoreAccount,
  onSignUp,
}: SignInFlowOptions) {
  // [React] useState: 지금 단계. undefined면 선택창이 닫혀 있다.
  // 구글 로그인이 실패해 돌아왔으면 처음부터 방법 고르기 단계를 열고 실패 이유를 보여 준다
  const [stage, setStage] = useState<SignInStage | undefined>(
    GOOGLE_LOGIN_ERROR_MESSAGE === undefined ? undefined : 'choose',
  )
  // 이메일 단계에서 입력한 값. 비밀번호 단계에서 ← 뒤로 가면 다시 채워 준다
  const [email, setEmail] = useState('')
  // 복구 단계에서 다시 쓸 비밀번호. 복구 단계로 갈 때만 채우고, 선택창을 닫으면 지운다
  const [password, setPassword] = useState('')
  const [errorMessage, setErrorMessage] = useState(GOOGLE_LOGIN_ERROR_MESSAGE)
  // 로그인 요청을 보내는 중인지. true면 선택창 입력이 막히고 진행 막대가 보인다
  const [isBusy, setIsBusy] = useState(false)
  // 비밀번호 단계에 보여 줄 안내 (회원가입 직후 "가입이 끝났습니다...")
  const [notice, setNotice] = useState<string>()

  // 다음 단계로 바꾼다. 앞 단계의 오류 메시지는 지운다. undefined를 넘기면 선택창이 닫힌다
  const goTo = (nextStage: SignInStage | undefined) => {
    setStage(nextStage)
    setErrorMessage(undefined)
    if (nextStage !== 'restore') {
      setPassword('')
    }
  }

  // 메뉴 Sign In → 방법 고르기부터, Sign in with Email → 이메일 단계부터
  const open = (startStage: 'choose' | 'email' = 'choose') => {
    setEmail('')
    setNotice(undefined)
    goTo(startStage)
  }

  // 이메일을 채운 채 비밀번호 단계부터 연다. noticeMessage는 왜 다시 로그인하는지 알려 주는 문장
  const openPasswordStep = (memberEmail: string, noticeMessage: string) => {
    setEmail(memberEmail)
    setNotice(noticeMessage)
    goTo('password')
  }

  // 회원가입이 끝나면 가입한 이메일로 로그인하게 한다 (와이어프레임 P-12: 가입 뒤 다시 로그인)
  const openAfterSignUp = (signedUpEmail: string) =>
    openPasswordStep(
      signedUpEmail,
      '회원가입이 끝났습니다. 비밀번호를 입력해 로그인해 주세요.',
    )

  // 비밀번호를 바꾸면 로그아웃되므로 새 비밀번호로 다시 로그인하게 한다
  const openAfterPasswordChange = (memberEmail: string) =>
    openPasswordStep(
      memberEmail,
      '비밀번호를 바꿨습니다. 새 비밀번호로 다시 로그인해 주세요.',
    )

  const close = () => goTo(undefined)

  // 이메일 단계에서 Enter. 앞뒤 빈칸을 지우고, 비어 있으면 오류를 띄우고 그 단계에 머문다
  const acceptEmail = (value: string) => {
    const trimmedEmail = value.trim()
    if (trimmedEmail === '') {
      setErrorMessage('이메일을 입력해 주세요.')
      return
    }
    setEmail(trimmedEmail)
    goTo('password')
  }

  // 비밀번호 단계에서 Enter → 로그인 요청. 성공하면 선택창을 닫고, 실패하면 서버가 보낸 이유를 빨간 상자에 띄운다
  // (예: "이메일 또는 비밀번호가 올바르지 않습니다.", 여러 번 틀리면 "로그인을 여러 번 실패해 잠시 잠겼습니다...")
  const acceptPassword = async (value: string) => {
    if (value === '') {
      setErrorMessage('비밀번호를 입력해 주세요.')
      return
    }
    setIsBusy(true)
    try {
      await signIn(email, value)
      close()
    } catch (error) {
      // 탈퇴한 지 2주 안인 계정이면 오류 대신 복구할지 묻는 단계로 간다 (PRIV-04)
      if (toErrorResponse(error)?.code === 'MEMBER_WITHDRAWN_EXCEPTION') {
        goTo('restore')
        setPassword(value)
        return
      }
      setErrorMessage(toErrorMessage(error))
    } finally {
      setIsBusy(false)
    }
  }

  // 복구 단계의 Restore Account → 탈퇴를 취소하고 바로 로그인한다
  const acceptRestore = async () => {
    setIsBusy(true)
    try {
      await restoreAccount(email, password)
      close()
    } catch (error) {
      setErrorMessage(toErrorMessage(error))
    } finally {
      setIsBusy(false)
    }
  }

  // 지금 단계(stage)를 선택창이 그릴 수 있는 모양(QuickInputStep)으로 바꾼다.
  // [React] 컴포넌트가 다시 그려질 때마다 실행되므로, stage·email·errorMessage가 바뀌면 화면도 따라 바뀐다
  const toStep = (): QuickInputStep | undefined => {
    switch (stage) {
      case 'choose':
        return {
          id: 'sign-in-choose',
          kind: 'pick',
          title: 'Sign In',
          placeholder: 'Select a sign-in method',
          items: [
            {
              label: 'Sign in with Email',
              icon: 'mail',
              onSelect: () => goTo('email'),
            },
            // 페이지를 떠나 구글 로그인 화면으로 간다 (끝나면 /oauth2/callback 으로 돌아온다)
            {
              label: 'Sign in with Google',
              icon: 'globe',
              onSelect: startGoogleLogin,
            },
            // 로그인 선택창을 닫고 회원가입 선택창을 연다
            {
              label: 'Sign Up',
              icon: 'person-add',
              onSelect: () => {
                close()
                onSignUp()
              },
            },
          ],
          errorMessage,
        }
      case 'email':
        return {
          id: 'sign-in-email',
          kind: 'input',
          title: 'Sign in with Email',
          stepNumber: { current: 1, total: 2 },
          onBack: () => goTo('choose'),
          placeholder: 'Email',
          prompt: "Press 'Enter' to continue",
          initialValue: email,
          onAccept: acceptEmail,
          errorMessage,
        }
      case 'password':
        return {
          id: 'sign-in-password',
          kind: 'input',
          title: email,
          stepNumber: { current: 2, total: 2 },
          onBack: () => goTo('email'),
          placeholder: 'Password',
          // ?? : 회원가입 직후 안내가 있으면 그 문장, 없으면 기본 안내
          prompt: notice ?? "Press 'Enter' to sign in",
          isPassword: true,
          // [React] void: 기다리지 않는 비동기 함수라는 표시. 결과는 acceptPassword 안에서 화면에 반영한다
          onAccept: (value) => void acceptPassword(value),
          errorMessage,
        }
      case 'restore':
        return {
          id: 'sign-in-restore',
          kind: 'pick',
          title: '탈퇴한 계정입니다. 2주 안에는 복구할 수 있습니다.',
          onBack: () => goTo('password'),
          placeholder: email,
          items: [
            {
              label: 'Restore Account',
              icon: 'history',
              description: '탈퇴를 취소하고 로그인',
              onSelect: () => void acceptRestore(),
            },
            { label: 'Cancel', icon: 'close', onSelect: close },
          ],
          errorMessage,
        }
      // 선택창이 닫힌 상태
      case undefined:
        return undefined
    }
  }

  return {
    step: toStep(),
    isBusy,
    open,
    openAfterSignUp,
    openAfterPasswordChange,
    close,
  }
}
