import { useState } from 'react'
import { toErrorMessage } from '../../api/client'
import {
  checkEmailAvailable,
  checkNicknameAvailable,
  signup,
} from '../../api/member'
import type { QuickInputStep } from '../../vscode/quickInputStep'

// 회원가입 선택창의 단계 (와이어프레임 P-12). ① 이메일 → ② 닉네임 → ③ 비밀번호 → ④ 비밀번호 확인 → ⑤ 약관 동의
const SIGN_UP_STAGES = [
  'email',
  'nickname',
  'password',
  'passwordConfirm',
  'terms',
] as const
// [React] (typeof 배열)[number]: 배열 안 값 중 하나라는 타입. 'email' | 'nickname' | ... 와 같다
type SignUpStage = (typeof SIGN_UP_STAGES)[number]

// 약관 동의 체크 항목 id
const TERMS_OF_SERVICE = 'termsOfService'
const PRIVACY_POLICY = 'privacyPolicy'

// 비밀번호 규칙 (회원 정책, 백엔드 PasswordRule과 같다): 8~64자, 영문·숫자·특수기호를 모두 넣는다
const PASSWORD_RULE_MESSAGE =
  '비밀번호는 8~64자이며 영문, 숫자, 특수기호를 모두 넣어 주세요.'

function isValidPassword(password: string): boolean {
  return (
    password.length >= 8 &&
    password.length <= 64 &&
    /[A-Za-z]/.test(password) &&
    /\d/.test(password) &&
    /[^A-Za-z\d\s]/.test(password)
  )
}

// 닉네임 길이 규칙 (백엔드 SignupRequest와 같다)
const MIN_NICKNAME_LENGTH = 2
const MAX_NICKNAME_LENGTH = 10

type SignUpFlowOptions = {
  // 약관 '열어 보기' → 약관 탭 열기
  onOpenTermsOfService: () => void
  onOpenPrivacyPolicy: () => void
  // 가입이 끝나면 로그인 선택창으로 (가입한 이메일을 넘긴다)
  onSignedUp: (email: string) => void
}

// 회원가입 선택창의 흐름. 단계마다 입력값을 검사하고, 마지막 약관 동의에서 가입 요청을 보낸다
export function useSignUpFlow({
  onOpenTermsOfService,
  onOpenPrivacyPolicy,
  onSignedUp,
}: SignUpFlowOptions) {
  // [React] useState: 지금 단계. undefined면 선택창이 닫혀 있다
  const [stage, setStage] = useState<SignUpStage>()
  // 단계마다 입력한 값. ← 뒤로 가면 입력칸에 다시 채워 준다
  const [email, setEmail] = useState('')
  const [nickname, setNickname] = useState('')
  const [password, setPassword] = useState('')
  const [errorMessage, setErrorMessage] = useState<string>()
  // 서버에 확인·가입 요청을 보내는 중인지 (선택창 입력이 막히고 진행 막대가 보인다)
  const [isBusy, setIsBusy] = useState(false)

  // 다음 단계로 바꾸고 앞 단계의 오류 메시지는 지운다. undefined면 선택창이 닫힌다
  const goTo = (nextStage: SignUpStage | undefined) => {
    setStage(nextStage)
    setErrorMessage(undefined)
  }

  // 메뉴 Sign Up → 이메일 단계부터. 앞에서 쓰다 만 값은 지운다
  const open = () => {
    setEmail('')
    setNickname('')
    setPassword('')
    goTo('email')
  }

  const close = () => goTo(undefined)

  // 서버 요청을 보내는 동안 isBusy를 켜고, 실패하면 서버가 보낸 이유를 빨간 상자에 띄운다
  const request = async (send: () => Promise<void>) => {
    setIsBusy(true)
    try {
      await send()
    } catch (error) {
      setErrorMessage(toErrorMessage(error))
    } finally {
      setIsBusy(false)
    }
  }

  // ① 이메일: 서버에 이미 가입한 이메일인지 물어본다 (형식 검사도 서버가 한다)
  const acceptEmail = (value: string) => {
    const trimmedEmail = value.trim()
    if (trimmedEmail === '') {
      setErrorMessage('이메일을 입력해 주세요.')
      return
    }
    void request(async () => {
      if (!(await checkEmailAvailable(trimmedEmail))) {
        setErrorMessage('이미 사용 중인 이메일입니다.')
        return
      }
      setEmail(trimmedEmail)
      goTo('nickname')
    })
  }

  // ② 닉네임: 길이를 먼저 보고, 서버에 중복·금칙어를 물어본다
  const acceptNickname = (value: string) => {
    const trimmedNickname = value.trim()
    if (
      trimmedNickname.length < MIN_NICKNAME_LENGTH ||
      trimmedNickname.length > MAX_NICKNAME_LENGTH
    ) {
      setErrorMessage('닉네임은 2자 이상 10자 이하로 입력해 주세요.')
      return
    }
    void request(async () => {
      if (!(await checkNicknameAvailable(trimmedNickname))) {
        setErrorMessage(
          '사용할 수 없는 닉네임입니다. 다른 닉네임을 입력해 주세요.',
        )
        return
      }
      setNickname(trimmedNickname)
      goTo('password')
    })
  }

  // ③ 비밀번호: 규칙만 화면에서 검사한다 (서버로 보내지 않는다)
  const acceptPassword = (value: string) => {
    if (!isValidPassword(value)) {
      setErrorMessage(PASSWORD_RULE_MESSAGE)
      return
    }
    setPassword(value)
    goTo('passwordConfirm')
  }

  // ④ 비밀번호 확인: ③과 같은지
  const acceptPasswordConfirm = (value: string) => {
    if (value !== password) {
      setErrorMessage('비밀번호가 같지 않습니다. 다시 입력해 주세요.')
      return
    }
    goTo('terms')
  }

  // ⑤ 약관 동의 → 가입 요청. 성공하면 로그인 선택창으로 (가입 뒤 바로 로그인하지 않는다, 와이어프레임 P-12)
  const acceptTerms = () => {
    void request(async () => {
      await signup({ email, password, nickname })
      close()
      onSignedUp(email)
    })
  }

  // 단계 번호 (1/5 ~ 5/5)
  const toStepNumber = (current: SignUpStage) => ({
    current: SIGN_UP_STAGES.indexOf(current) + 1,
    total: SIGN_UP_STAGES.length,
  })

  // 지금 단계(stage)를 선택창이 그릴 수 있는 모양(QuickInputStep)으로 바꾼다.
  // [React] 컴포넌트가 다시 그려질 때마다 실행되므로, 단계·입력값·오류가 바뀌면 화면도 따라 바뀐다
  const toStep = (): QuickInputStep | undefined => {
    switch (stage) {
      case 'email':
        return {
          id: 'sign-up-email',
          kind: 'input',
          title: 'Sign Up',
          stepNumber: toStepNumber(stage),
          placeholder: 'Email',
          prompt: "Press 'Enter' to continue",
          initialValue: email,
          onAccept: acceptEmail,
          errorMessage,
        }
      case 'nickname':
        return {
          id: 'sign-up-nickname',
          kind: 'input',
          title: 'Sign Up',
          stepNumber: toStepNumber(stage),
          onBack: () => goTo('email'),
          placeholder: 'Nickname (2~10자)',
          prompt: "Press 'Enter' to continue",
          initialValue: nickname,
          onAccept: acceptNickname,
          errorMessage,
        }
      case 'password':
        return {
          id: 'sign-up-password',
          kind: 'input',
          title: 'Sign Up',
          stepNumber: toStepNumber(stage),
          onBack: () => goTo('nickname'),
          placeholder: 'Password',
          prompt: '8~64자, 영문·숫자·특수기호를 모두 넣어 주세요',
          isPassword: true,
          onAccept: acceptPassword,
          errorMessage,
        }
      case 'passwordConfirm':
        return {
          id: 'sign-up-password-confirm',
          kind: 'input',
          title: 'Sign Up',
          stepNumber: toStepNumber(stage),
          onBack: () => goTo('password'),
          placeholder: 'Confirm Password',
          prompt: '비밀번호를 한 번 더 입력해 주세요',
          isPassword: true,
          onAccept: acceptPasswordConfirm,
          errorMessage,
        }
      case 'terms':
        return {
          id: 'sign-up-terms',
          kind: 'check',
          title: 'Sign Up',
          stepNumber: toStepNumber(stage),
          onBack: () => goTo('passwordConfirm'),
          items: [
            {
              id: TERMS_OF_SERVICE,
              label: '이용약관 동의',
              isRequired: true,
              action: { label: '열어 보기', onClick: onOpenTermsOfService },
            },
            {
              id: PRIVACY_POLICY,
              label: '개인정보처리방침 동의',
              isRequired: true,
              action: { label: '열어 보기', onClick: onOpenPrivacyPolicy },
            },
          ],
          onAccept: acceptTerms,
          errorMessage,
        }
      // 선택창이 닫힌 상태
      case undefined:
        return undefined
    }
  }

  return { step: toStep(), isBusy, open, close }
}
