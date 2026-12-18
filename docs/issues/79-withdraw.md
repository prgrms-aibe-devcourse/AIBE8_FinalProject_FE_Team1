# #79 회원 탈퇴를 할 수 없다

- 이슈: #79 · 담당: 영서 · 작성일: 2026-12-10

## 한 줄 요약

마이페이지 Account → Delete Account → 확인 창에 비밀번호를 넣고 탈퇴하면 비로그인 상태가 되고, 2주 안에 다시 로그인하면 복구할지 묻는다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | 마이페이지 목차 Account, Delete Account 버튼, VSCode 확인 창 모양의 탈퇴 확인 창(삭제 안내 + 비밀번호 칸) |
| 화면 | 로그인 선택창 복구 단계: "탈퇴한 계정입니다. 2주 안에는 복구할 수 있습니다." → Restore Account / Cancel |
| 새 컴포넌트 | `WithdrawDialog` — `Dialog` 안에 삭제 안내와 비밀번호 칸 |
| api | `DELETE /api/members/me` (본문 `{ password }`), `POST /api/public/auth/restore` |
| 바뀐 것 | `useAuth` — `withdraw`, `restoreAccount` / `useSignInFlow` — `restore` 단계 |
| 바뀐 것 | `api/client.ts` 응답 인터셉터 — 재발급은 `UNAUTHORIZED_EXCEPTION`(토큰 없음·만료) 401일 때만 |

## 흐름

```
사용자: 계정 메뉴 → My Page → Account → Delete Account
 → MyPage: isWithdrawDialogOpen = true → WithdrawDialog
사용자: 비밀번호 입력 → 탈퇴 (또는 Enter)
 → useAuth.withdraw → DELETE /api/members/me { password }
 → 성공(204): 토큰 지움, authState = signedOut, 확인 창 닫힘, 탭은 "로그인하면..." 안내
 → 실패: 확인 창 안에 빨간 글자 ("비밀번호가 올바르지 않습니다.")

2주 안에 같은 계정으로 로그인
 → POST /login → 403 MEMBER_WITHDRAWN_EXCEPTION
 → useSignInFlow: restore 단계 (입력한 비밀번호는 이 단계에서만 기억)
사용자: Restore Account
 → useAuth.restoreAccount → POST /restore → GET /me → 로그인 상태
```

## 핵심 컴포넌트·함수

### `WithdrawDialog`

- 하는 일: 약관 3장(회원 탈퇴)과 같은 삭제 안내를 보여 주고, 비밀번호를 받아 탈퇴를 요청한다.
- 왜: 이메일 가입 회원은 서버가 비밀번호를 확인한다. 실수로 Enter를 눌러 탈퇴하지 않게 첫 번째 버튼(처음 포커스)을 '취소'로 둔다.

### 응답 인터셉터의 `isTokenRejected`

- 하는 일: 401 중에서 토큰 때문에 막힌 경우만 재발급한다.
- 왜: 탈퇴 비밀번호가 틀려도 401(`PASSWORD_MISMATCH_EXCEPTION`)이 온다. 전에는 이때도 재발급 → 다시 탈퇴 요청을 보내 요청이 세 번 갔다.

```ts
const isTokenRejected =
  error.response?.status === 401 &&
  toErrorResponse(error)?.code === 'UNAUTHORIZED_EXCEPTION'
```

## 헷갈리기 쉬운 것

- `apiClient.delete(url, { data })`: axios에서 DELETE 요청에 본문을 보내려면 두 번째 인자의 `data`에 넣는다.
- 탈퇴 성공 뒤 `setIsWithdrawDialogOpen(false)`: 마이페이지 탭은 화면에 남아 있다가(안내 문구로만 바뀜) 다시 로그인하면 원래 내용으로 돌아온다. 이때 확인 창 상태가 남아 있으면 확인 창이 다시 열려서 닫아 준다.

## 한계·다음 이슈

- 구글로만 가입한 회원은 비밀번호가 없다. 구글 로그인(#76) 때 내 정보에 가입 방식이 오면 비밀번호 칸을 빼고 본문 없이 보낸다.
