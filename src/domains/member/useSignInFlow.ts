import { useState } from 'react'
import type { QuickInputStep } from '../../vscode/QuickInput'

// 로그인 선택창의 단계 (와이어프레임 P-11)
// - choose: 로그인 방법 고르기 (이메일 / Google / 회원가입)
// - email: 이메일 입력 (1/2)
// - password: 비밀번호 입력 (2/2)
type SignInStage = 'choose' | 'email' | 'password'

// 로그인 선택창의 흐름. 지금 단계(step)를 만들어 주면 화면(QuickInput)이 그 단계를 그린다
export function useSignInFlow() {
  // [React] useState: 지금 단계. undefined면 선택창이 닫혀 있다
  const [stage, setStage] = useState<SignInStage>()
  // 이메일 단계에서 입력한 값. 비밀번호 단계에서 ← 뒤로 가면 다시 채워 준다
  const [email, setEmail] = useState('')
  const [errorMessage, setErrorMessage] = useState<string>()

  const goTo = (nextStage: SignInStage | undefined) => {
    setStage(nextStage)
    setErrorMessage(undefined)
  }

  // 메뉴 Sign In → 방법 고르기부터, Sign in with Email → 이메일 단계부터
  const open = (startStage: 'choose' | 'email' = 'choose') => {
    setEmail('')
    goTo(startStage)
  }

  const close = () => goTo(undefined)

  const acceptEmail = (value: string) => {
    const trimmedEmail = value.trim()
    if (trimmedEmail === '') {
      setErrorMessage('이메일을 입력해 주세요.')
      return
    }
    setEmail(trimmedEmail)
    goTo('password')
  }

  // 로그인 요청은 이메일 로그인(#74)에서 붙인다
  const acceptPassword = (value: string) => {
    if (value === '') {
      setErrorMessage('비밀번호를 입력해 주세요.')
    }
  }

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
            // 구글 로그인(#76)·회원가입(#75)이 생기면 연결한다
            { label: 'Sign in with Google', icon: 'globe', onSelect: close },
            { label: 'Sign Up', icon: 'person-add', onSelect: close },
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
          prompt: "Press 'Enter' to sign in",
          isPassword: true,
          onAccept: acceptPassword,
          errorMessage,
        }
      case undefined:
        return undefined
    }
  }

  return { step: toStep(), open, close }
}
