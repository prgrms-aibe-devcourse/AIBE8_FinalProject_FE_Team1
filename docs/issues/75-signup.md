# #75 회원가입을 할 수 없다

- 이슈: #75 · 담당: 영서 · 작성일: 2026-12-10

## 한 줄 요약

Sign Up을 누르면 화면 위쪽 선택창에서 이메일 → 닉네임 → 비밀번호 → 비밀번호 확인 → 약관 동의(1/5~5/5)로 가입하고, 끝나면 가입한 이메일로 로그인 비밀번호 단계가 열린다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | 회원가입 선택창 5단계. 마지막은 체크박스 2개(이용약관·개인정보처리방침, 필수) + 열어 보기 + OK |
| 새 훅 | `useSignUpFlow` (domains/member) — 단계별 검사와 가입 요청 |
| api | `GET /api/public/auth/check-email`, `GET /api/public/auth/check-nickname`, `POST /api/public/auth/signup` |
| 바뀐 것 | `QuickInput` — `check` 단계(체크박스 + 필수 + 오른쪽 글자 버튼 + OK), 한글 조합 중 Enter 건너뛰기 |
| 바뀐 것 | `useSignInFlow` — 방법 고르기의 Sign Up 연결, `openAfterSignUp`(가입한 이메일로 비밀번호 단계부터) |
| 바뀐 것 | `ActivityBar` — 톱니바퀴·계정 메뉴의 Sign Up을 `onSignUp`에 연결 |

## 흐름

```
사용자: 톱니바퀴(또는 계정 메뉴, 로그인 선택창) → Sign Up
 → useSignUpFlow.open → ① 이메일 (1/5)
 ① Enter → GET check-email   이미 있으면 "이미 사용 중인 이메일입니다." / 형식이 틀리면 서버 메시지
 ② 닉네임 Enter → 2~10자 검사 → GET check-nickname   중복·금칙어면 "사용할 수 없는 닉네임입니다..."
 ③ 비밀번호 Enter → 8~64자, 영문·숫자·특수기호 검사 (화면에서만)
 ④ 비밀번호 확인 Enter → ③과 같은지
 ⑤ 필수 두 개 체크 → OK 켜짐 → POST signup
 → 성공: 선택창 닫고 signInFlow.openAfterSignUp(email)
   → 로그인 비밀번호 단계 (2/2), "회원가입이 끝났습니다. 비밀번호를 입력해 로그인해 주세요."
 → 실패: 서버 메시지를 ⑤ 단계 빨간 상자에
```

## 핵심 컴포넌트·함수

### `useSignUpFlow()`

- 하는 일: 단계마다 값을 검사하고, 통과하면 다음 단계로 넘긴다. 서버에 묻는 단계는 `request`로 감싸 요청 중 표시와 실패 메시지를 한곳에서 처리한다.
- 왜: 이메일·닉네임은 마지막에 실패하면 처음부터 다시 써야 하므로 그 단계에서 바로 서버에 묻는다. 비밀번호 규칙은 서버(`PasswordRule`)와 같은 규칙을 화면에서 먼저 본다.

```ts
void request(async () => {
  if (!(await checkEmailAvailable(trimmedEmail))) {
    setErrorMessage('이미 사용 중인 이메일입니다.')
    return
  }
  setEmail(trimmedEmail)
  goTo('nickname')
})
```

### `QuickInput`의 `check` 단계

- 하는 일: 체크박스 목록과 OK 버튼. `isRequired` 항목을 모두 체크해야 OK가 눌린다.
- 왜: VSCode Quick Pick의 여러 개 고르기(체크박스 + OK) 모양을 따른다 (와이어프레임 P-12b).

## 헷갈리기 쉬운 것

- `event.nativeEvent.isComposing`: 한글을 조합하는 중이면 true. 이때 누른 Enter는 글자를 끝내는 Enter라 건너뛴다. 안 막으면 Enter 한 번에 확인 요청이 두 번 갈 수 있다.
- `(typeof SIGN_UP_STAGES)[number]`: 배열에 적은 값 중 하나라는 타입. 단계 번호(1/5)도 이 배열 순서로 계산한다.

## 한계·다음 이슈

- 체크 단계의 체크박스는 브라우저 기본 모양에 색만 맞췄다.
- 구글 회원가입은 구글 로그인(#76)에서 처음 로그인할 때 자동으로 된다.
