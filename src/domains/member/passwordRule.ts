// 회원가입과 비밀번호 변경이 같이 쓰는 비밀번호 규칙 (회원 정책, 백엔드 PasswordRule과 같다): 8~64자, 영문·숫자·특수기호를 모두 넣는다
export const PASSWORD_RULE_MESSAGE =
  '비밀번호는 8~64자이며 영문, 숫자, 특수기호를 모두 넣어 주세요.'

export function isValidPassword(password: string): boolean {
  return (
    password.length >= 8 &&
    password.length <= 64 &&
    /[A-Za-z]/.test(password) &&
    /\d/.test(password) &&
    /[^A-Za-z\d\s]/.test(password)
  )
}
