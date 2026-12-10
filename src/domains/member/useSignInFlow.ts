import { useState } from 'react'
import { toErrorMessage } from '../../api/client'
import type { QuickInputStep } from '../../vscode/QuickInput'

// 로그인 선택창의 단계 (와이어프레임 P-11)
// - choose: 로그인 방법 고르기 (이메일 / Google / 회원가입)
// - email: 이메일 입력 (1/2)
// - password: 비밀번호 입력 (2/2)
type SignInStage = 'choose' | 'email' | 'password'

type SignInFlowOptions = {
  // 이메일·비밀번호로 로그인하는 함수 (useAuth의 signIn). 실패하면 에러를 던진다
  signIn: (email: string, password: string) => Promise<void>
}

// 로그인 선택창의 흐름. 지금 단계(step)를 만들어 주면 화면(QuickInput)이 그 단계를 그린다
export function useSignInFlow({ signIn }: SignInFlowOptions) {
  // [React] useState: 지금 단계. undefined면 선택창이 닫혀 있다
  const [stage, setStage] = useState<SignInStage>()
  // 이메일 단계에서 입력한 값. 비밀번호 단계에서 ← 뒤로 가면 다시 채워 준다
  const [email, setEmail] = useState('')
  const [errorMessage, setErrorMessage] = useState<string>()
  // 로그인 요청을 보내는 중인지. true면 선택창 입력이 막히고 진행 막대가 보인다
  const [isBusy, setIsBusy] = useState(false)

  // 다음 단계로 바꾼다. 앞 단계의 오류 메시지는 지운다. undefined를 넘기면 선택창이 닫힌다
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
          // [React] void: 기다리지 않는 비동기 함수라는 표시. 결과는 acceptPassword 안에서 화면에 반영한다
          onAccept: (value) => void acceptPassword(value),
          errorMessage,
        }
      // 선택창이 닫힌 상태
      case undefined:
        return undefined
    }
  }

  return { step: toStep(), isBusy, open, close }
}
