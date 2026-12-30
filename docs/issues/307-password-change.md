# #307 마이페이지에서 비밀번호 변경

- 이슈: #307 · 담당: Luvys99 · 작성일: 2026-12-29

## 한 줄 요약

이메일로 가입한 회원이 My Page → Account에서 비밀번호를 바꾼다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | Account 목차에 Change Password 항목. 구글 회원에게는 그리지 않는다 |
| 새 컴포넌트 | `PasswordChangeDialog` — 현재·새 비밀번호·확인 칸이 있는 창 |
| 새 함수 | `openAfterPasswordChange` — 새 비밀번호로 다시 로그인하는 선택창을 연다 |
| api | `changePassword` — `PATCH /api/members/me/password` |
| 바뀐 것 | 비밀번호 규칙을 `useSignUpFlow`에서 `passwordRule.ts`로 옮겨 가입과 같이 쓴다 |
| 바뀐 것 | `WithdrawDialog.module.css`를 `PasswordForm.module.css`로 바꿔 탈퇴 창과 같이 쓴다 |

## 흐름

```
사용자: Change Password → 세 칸 입력 → 변경
 → PasswordChangeDialog: 빈칸·규칙·확인 칸을 검사   (어긋나면 요청하지 않고 창에 이유를 보여 준다)
 → Workbench.changePassword → useAuth.changePassword
 → PATCH /api/members/me/password   (현재 비밀번호가 틀리면 401, 서버 메시지를 창에 보여 준다)
 → 비로그인 상태로 바꾸고 마이페이지를 닫는다
 → 이메일이 채워진 로그인 선택창이 열린다
```

## 핵심 컴포넌트·함수

### `Workbench.changePassword`

- 하는 일: 비밀번호를 바꾸고, 마이페이지를 닫고, 로그인 선택창을 연다
- 왜: 성공하면 서버가 모든 기기의 Refresh Token(로그인을 유지하는 토큰)을 지운다. 화면도 바로 로그아웃해야 서버와 상태가 맞는다

```tsx
await auth.changePassword(currentPassword, newPassword)
closeModal()
signInFlow.openAfterPasswordChange(email)
```

## 다른 사람이 쓰는 법

- 비밀번호 규칙이 필요하면 `passwordRule.ts`의 `isValidPassword`와 `PASSWORD_RULE_MESSAGE`를 쓴다. 백엔드 `PasswordRule`과 같게 유지한다.

## 헷갈리기 쉬운 것

- 현재 비밀번호를 틀린 횟수는 로그인 실패와 함께 센다. 여러 번 틀리면 계정이 잠긴다.
- 칸이 여러 개인 form은 submit 버튼이 있어야 Enter로 제출된다. 그래서 보이지 않는 submit 버튼을 둔다.

## 한계·다음 이슈

- 비밀번호를 잊은 회원이 다시 정하는 기능은 없다.
