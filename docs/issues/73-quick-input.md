# #73 로그인·회원가입에 쓸 화면 위쪽 선택창(Quick Pick)이 없다

- 이슈: #73 · 담당: 영서 · 작성일: 2026-12-10

## 한 줄 요약

톱니바퀴 Sign In이나 계정 메뉴 Sign in with Email을 누르면 VSCode 계정 로그인처럼 화면 위쪽에 선택창이 열리고, 방법 고르기 → 이메일(1/2) → 비밀번호(2/2)로 넘어간다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | 화면 위쪽 가운데 선택창: 제목 줄(← 뒤로 · 제목 · 1/2), 입력칸, 항목 목록 또는 안내 문구, 오류면 빨간 상자 |
| 새 컴포넌트 | `QuickInput` — 단계 하나를 그린다. `pick`(항목 고르기)과 `input`(글자 입력) 두 종류 |
| 새 훅 | `useSignInFlow` (domains/member) — 로그인 선택창의 단계(choose·email·password)와 입력한 이메일을 기억한다 |
| 바뀐 것 | `ActivityBar` — 톱니바퀴 Sign In, 계정 메뉴 Sign in with Email을 `onSignIn`에 연결 |
| 바뀐 것 | `theme.css` — 오류 색 `--vscode-inputValidation-errorBackground`·`errorBorder`, `--vscode-errorForeground` (기본 테마 3개) |

## 흐름

```
사용자: 톱니바퀴 → Sign In
 → Workbench: signInFlow.open()            (계정 메뉴 Sign in with Email이면 open('email'))
 → useSignInFlow: stage = 'choose' → step(pick) 만들기
 → QuickInput: 방법 목록. ↑↓·Enter 또는 클릭
사용자: Sign in with Email
 → stage = 'email' → 이메일 입력 (1/2). 비우고 Enter면 "이메일을 입력해 주세요."
 → stage = 'password' → 비밀번호 입력 (2/2), 글자는 가려서 보인다
사용자: ← 또는 Esc·바깥 클릭
 → 이전 단계(입력한 이메일이 남아 있다) / 선택창 닫기
```

## 핵심 컴포넌트·함수

### `QuickInput`

- 하는 일: 부르는 쪽이 넘긴 단계(`step`) 하나만 그린다. 다음에 어느 단계로 갈지는 모른다.
- 왜: 로그인(#74)·회원가입(#75)이 같은 모양을 쓰고 단계만 다르다. 화면과 흐름을 나눠 두면 흐름 훅만 새로 만들면 된다.

```tsx
{step.kind === 'pick' ? (
  <PickStep key={step.id} step={step} isBusy={isBusy} onClose={onClose} />
) : (
  <InputStep key={step.id} step={step} isBusy={isBusy} onClose={onClose} />
)}
```

### `useSignInFlow()`

- 하는 일: 지금 단계(stage)로 `QuickInputStep`을 만들어 돌려준다. `open`·`close`도 준다.
- 왜: 단계 순서와 검사 규칙은 회원 도메인의 일이라 `domains/member`에 둔다.

## 다른 사람이 쓰는 법

- 새 선택창 흐름은 `QuickInputStep`을 만들어 `<QuickInput step={...} onClose={...} />`에 넘긴다.
- 단계마다 `id`를 다르게 준다. `id`가 바뀌면 입력칸이 비워진다.
- 서버 요청 중에는 `isBusy`를 넘기면 입력이 막히고 위쪽에 진행 막대가 지나간다.

## 헷갈리기 쉬운 것

- `key={step.id}`: key가 바뀌면 React가 컴포넌트를 새로 만든다. 그래서 단계가 바뀔 때 입력칸 글자가 처음 값(`initialValue`)으로 돌아간다.
- `Extract<QuickInputStep, { kind: 'pick' }>`: 여러 모양 중 `kind`가 `pick`인 모양만 고르는 TypeScript 문법.

## 한계·다음 이슈

- 비밀번호 단계에서 Enter를 눌러도 아직 로그인하지 않는다 → #74에서 로그인 요청을 붙인다.
- Sign in with Google(#76), Sign Up(#75)은 아직 선택창만 닫힌다.
