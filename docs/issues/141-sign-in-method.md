# #141 구글 회원도 (Email)로 보이고 탈퇴 때 비밀번호를 묻는다

- 이슈: #141 · 담당: 영서 · 작성일: 2026-12-10

## 한 줄 요약

내 정보 응답의 가입 방식(`signInMethod`, BE #119)을 보고, 계정 메뉴·마이페이지에 `(Email)` / `(Google)`을 나눠 보여 주고, 구글 회원은 비밀번호 없이 탈퇴한다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| api | `Member.signInMethod` (`'EMAIL' \| 'GOOGLE'`), `SIGN_IN_METHOD_LABELS`, `withdraw(password?)` — 비밀번호가 없으면 본문 없이 `DELETE /api/members/me` |
| 화면 | 계정 메뉴 `닉네임 (Google)`, 마이페이지 Email 항목 `someone@gmail.com (Google)` |
| 화면 | 탈퇴 확인 창: 구글 회원은 비밀번호 칸이 없고, 복구 안내가 "같은 구글 계정으로 다시 로그인하면 …" |
| 바뀐 것 | `WithdrawDialog` — `requiresPassword` / `MyPage` — 가입 방식 표시, 탈퇴 안내 문구 / `Workbench` — 계정 메뉴 이름에 가입 방식을 붙여 넘김 |

## 흐름

```
GET /api/members/me → { …, signInMethod: 'GOOGLE' }
 → Workbench: accountName = '개발자 (Google)' → 계정 메뉴 맨 위 줄
 → MyPage: 'someone@gmail.com (Google)'
사용자: 마이페이지 → Account → Delete Account
 → WithdrawDialog(requiresPassword = signInMethod === 'EMAIL')
    구글: 비밀번호 칸 없음 → 탈퇴 → withdraw() → DELETE (본문 없음)
    이메일: 비밀번호 입력 → 탈퇴 → withdraw(password) → DELETE { password }
 → 성공: 비로그인 상태
```

## 핵심 컴포넌트·함수

### `withdraw(password?)` (api/member.ts)

- 하는 일: 비밀번호가 있으면 본문에 담고, 없으면 본문 없이 보낸다.
- 왜: 백엔드는 구글로만 가입한 회원의 비밀번호를 확인하지 않는다 (`WithdrawRequest` 주석). 이메일 회원은 비밀번호가 틀리면 401.

```ts
await apiClient.delete('/api/members/me', {
  data: password === undefined ? undefined : { password },
})
```

## 한계·다음 이슈

- 백엔드 #119가 병합되어야 실제 응답에 `signInMethod`가 온다. 그 전에는 가입 방식이 비어 있다.
