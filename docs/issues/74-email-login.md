# #74 이메일로 로그인할 수 없다

- 이슈: #74 · 담당: 영서 · 작성일: 2026-12-10

## 한 줄 요약

로그인 선택창의 비밀번호 단계에서 Enter를 누르면 서버에 로그인하고, 새로고침해도 로그인이 유지되며, Access Token이 만료되면 알아서 다시 받는다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| api | `POST /api/public/auth/login` — Access Token(본문) + Refresh Token(HttpOnly 쿠키) |
| api | `POST /api/public/auth/reissue` — 쿠키로 새 Access Token / `POST /api/public/auth/logout` / `GET /api/members/me` — 내 정보 |
| 바뀐 것 | `api/client.ts` — `withCredentials`, 요청마다 `Authorization: Bearer` 헤더, 401이면 한 번 재발급 후 다시 요청, `toErrorMessage` |
| 새 파일 | `api/member.ts` — `login`·`logout`·`getMyInfo`, `Member` 타입 |
| 새 훅 | `useAuth` (domains/member) — 로그인 상태(`checking`·`signedOut`·`signedIn`), `signIn`·`signOut` |
| 바뀐 것 | `useSignInFlow` — 비밀번호 Enter → `signIn`, 요청 중 `isBusy`, 실패 메시지 |

## 흐름

```
사용자: 이메일 → 비밀번호 입력 후 Enter
 → useSignInFlow.acceptPassword: isBusy = true (입력 막힘, 진행 막대)
 → useAuth.signIn
   → api/member.ts login: POST /api/public/auth/login → Access Token을 메모리에 저장, 쿠키는 브라우저가 저장
   → getMyInfo: GET /api/members/me (헤더에 Bearer 토큰)
 → 성공: authState = signedIn, 선택창 닫힘
 → 실패: 서버 message를 빨간 상자에 ("이메일 또는 비밀번호가 올바르지 않습니다.", 잠금 안내 등)

화면을 새로 열 때
 → useAuth: POST /reissue (쿠키) → 성공이면 GET /me → signedIn / 실패면 signedOut

로그인 중 요청이 401 (Access Token 15분 만료)
 → client.ts 응답 인터셉터: POST /reissue → 같은 요청 다시 보내기
 → 재발급도 실패: 토큰 지우고 onSessionExpired → signedOut
```

## 핵심 컴포넌트·함수

### `api/client.ts`의 인터셉터

- 하는 일: 요청에 토큰을 넣고, 401이면 한 번만 재발급해서 다시 보낸다.
- 왜: 화면 코드마다 토큰·만료를 신경 쓰지 않게 한곳에서 처리한다. 로그인·재발급 요청(`/api/public/auth`)의 401은 "비밀번호 틀림" 같은 뜻이라 재발급하지 않는다.

```ts
if (error.response?.status !== 401 || accessToken === undefined || isAuthRequest || request.isRetried) {
  throw error
}
request.isRetried = true
await reissueAccessToken()
return apiClient(request)
```

### `reissueAccessToken()`

- 하는 일: 진행 중인 재발급이 있으면 그 요청을 같이 기다린다.
- 왜: 서버가 Refresh Token을 쓸 때마다 새것으로 바꾼다(로테이션). 두 요청이 동시에 재발급하면 두 번째가 실패해 로그아웃된다.

### `useAuth()`

- 하는 일: 화면이 열릴 때 로그인이 남아 있는지 확인하고, 로그인 상태를 들고 있는다.
- 왜: Access Token은 보안상 메모리에만 둔다(localStorage는 다른 스크립트가 읽을 수 있다). 그래서 새로고침하면 쿠키로 다시 받아야 한다.

## 다른 사람이 쓰는 법

- 로그인이 필요한 API도 `apiClient`로 부르면 된다. 토큰 헤더·만료 재발급은 자동이다.
- 실패 메시지를 화면에 보여 줄 때는 `toErrorMessage(error)`를 쓴다. 입력값 검사 실패면 칸별 이유, 아니면 서버 message가 나온다.

## 헷갈리기 쉬운 것

- `withCredentials: true`: 주소가 다른 서버(5173 → 8080)에 쿠키를 보내고 받으려면 켜야 한다.
- `??=`: 왼쪽이 비어 있을 때만 오른쪽 값을 넣는다.

## 한계·다음 이슈

- 로그인해도 메뉴는 아직 그대로다 → 톱니바퀴(#65)·계정 메뉴(#66)에서 로그인 상태에 맞게 바꾸고 Sign Out을 붙인다.
- 탈퇴 유예 회원의 복구 안내는 #79에서 한다.
- 로컬에서 쓰려면 `.env`가 있어야 한다 (`cp .env.example .env`). 없으면 요청이 백엔드가 아니라 Vite 서버로 간다.
