import { GOOGLE_LOGIN_URL } from '../../api/member'

// 구글 로그인이 끝나면 백엔드가 돌려보내는 프론트 주소 (백엔드 readme.oauth2.redirect-uri)
const CALLBACK_PATH = '/oauth2/callback'

// 백엔드가 ?error= 로 붙여 보내는 에러 코드와 화면에 보여 줄 문장 (백엔드 #91)
const GOOGLE_ERROR_MESSAGES: Record<string, string> = {
  GOOGLE_EMAIL_ALREADY_REGISTERED_EXCEPTION:
    '이 구글 계정의 이메일은 이미 이메일로 가입되어 있습니다. 이메일로 로그인해 주세요.',
  GOOGLE_LOGIN_FAILED_EXCEPTION:
    '구글 로그인에 실패했습니다. 다시 시도해 주세요.',
}

// 구글 로그인 시작: 이 페이지를 떠나 백엔드 → 구글 로그인 화면으로 이동한다
export function startGoogleLogin() {
  window.location.assign(GOOGLE_LOGIN_URL)
}

// 구글 로그인에서 돌아왔을 때의 결과. 이 파일을 처음 불러올 때(페이지를 열 때) 딱 한 번 계산한다.
// 컴포넌트 안에서 계산하면 개발 모드(StrictMode)에서 두 번 실행되는데, 두 번째에는 주소가 이미 바뀌어 결과를 잃는다
export const GOOGLE_LOGIN_ERROR_MESSAGE = readGoogleLoginResult()

// 구글 로그인에서 돌아온 주소(/oauth2/callback)면
// 주소를 처음 주소(/)로 바꾸고(새로고침해도 다시 처리하지 않게), 실패했으면 보여 줄 문장을 돌려준다.
// 성공이면 따로 할 일이 없다: 백엔드가 Refresh Token 쿠키를 심어 두어서, useAuth가 화면을 열 때 하는 재발급으로 로그인된다
function readGoogleLoginResult(): string | undefined {
  if (window.location.pathname !== CALLBACK_PATH) {
    return undefined
  }
  const errorCode = new URLSearchParams(window.location.search).get('error')
  window.history.replaceState(null, '', '/')
  if (errorCode === null) {
    return undefined
  }
  return (
    GOOGLE_ERROR_MESSAGES[errorCode] ??
    '구글 로그인에 실패했습니다. 다시 시도해 주세요.'
  )
}
