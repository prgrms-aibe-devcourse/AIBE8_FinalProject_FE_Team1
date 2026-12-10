# #76 구글로 로그인할 수 없다

- 이슈: #76 · 담당: 영서 · 작성일: 2026-12-10

## 한 줄 요약

계정 메뉴나 로그인 선택창의 Sign in with Google을 누르면 구글 로그인 화면으로 갔다가 돌아와 로그인된다. 실패해서 돌아오면 로그인 선택창에 이유가 뜬다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | Sign in with Google (계정 메뉴, 로그인 선택창 방법 고르기) → 구글 로그인 → 돌아와서 로그인 상태 |
| 화면 | 실패해서 돌아오면 로그인 선택창이 열리고 빨간 상자에 이유 |
| 새 파일 | `domains/member/googleLogin.ts` — `startGoogleLogin`, `GOOGLE_LOGIN_ERROR_MESSAGE` |
| api | `GOOGLE_LOGIN_URL` = `{백엔드}/oauth2/authorization/google` (axios 요청이 아니라 페이지 이동) |
| 바뀐 것 | `useSignInFlow` — 구글 실패로 돌아왔으면 처음부터 방법 고르기 단계 + 오류 / `ActivityBar` — `onSignInWithGoogle` |

## 흐름

```
사용자: Sign in with Google
 → startGoogleLogin: window.location.assign(GOOGLE_LOGIN_URL)   (이 페이지를 떠남)
 → 백엔드 → 구글 로그인·동의 → 백엔드(#91): 회원 찾기/자동 가입, Refresh Token 쿠키
 → 프론트 /oauth2/callback 으로 돌아옴 (실패면 ?error=코드)
 → googleLogin.ts를 처음 불러올 때: 주소를 / 로 바꾸고 error가 있으면 문장으로 바꿔 둠
 → 성공: useAuth가 화면을 열 때 하는 재발급(POST /reissue)으로 로그인
 → 실패: useSignInFlow가 방법 고르기 단계 + 오류 문장으로 시작
     GOOGLE_EMAIL_ALREADY_REGISTERED_EXCEPTION → "…이미 이메일로 가입되어 있습니다. 이메일로 로그인해 주세요."
     GOOGLE_LOGIN_FAILED_EXCEPTION 또는 모르는 코드 → "구글 로그인에 실패했습니다. 다시 시도해 주세요."
```

## 핵심 컴포넌트·함수

### `GOOGLE_LOGIN_ERROR_MESSAGE` (googleLogin.ts)

- 하는 일: 페이지를 열 때 딱 한 번, 주소가 `/oauth2/callback`이면 결과를 읽고 주소를 `/`로 바꾼다.
- 왜 컴포넌트 밖에서: 개발 모드(StrictMode)는 컴포넌트의 처음 값 계산을 두 번 한다. 첫 번째에 주소를 바꾸면 두 번째에는 결과가 사라진다. 파일을 불러올 때 계산하면 한 번만 실행된다.
- 왜 주소를 바꾸나: 새로고침했을 때 같은 실패 문구가 또 뜨지 않게 한다.

### 성공은 따로 처리하지 않는다

- 백엔드가 Access Token을 주소에 붙이지 않고 Refresh Token 쿠키만 심는다(주소는 기록에 남으니까). 프론트는 원래 화면을 열 때마다 재발급을 시도하므로(#74) 그대로 로그인된다.

## 헷갈리기 쉬운 것

- `window.location.assign(url)`: 그 주소로 페이지를 이동한다. 구글 로그인은 다른 사이트를 거쳐야 해서 axios로는 할 수 없다.
- `window.history.replaceState(null, '', '/')`: 페이지를 다시 불러오지 않고 주소창의 주소만 바꾼다.

## 한계·다음 이슈

- 내 정보 응답(`MemberResponse`)에 가입 방식이 없어서, 구글 회원도 계정 메뉴에 `(Email)`로 보이고 탈퇴 창이 비밀번호를 묻는다 → 백엔드에서 가입 방식을 내려 주면 고친다.
- 배포할 때 서버가 `/oauth2/callback` 주소에도 index.html을 돌려줘야 한다 (개발 서버 Vite는 알아서 돌려준다).
