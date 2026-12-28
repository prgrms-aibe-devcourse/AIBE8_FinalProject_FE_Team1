# #268 비로그인 회원이 Codex 탭 입력창을 누르면 로그인 창 열기

- 이슈: #268 · 담당: 현정 · 작성일: 2026-12-27

## 한 줄 요약

로그인하지 않고 Codex 탭의 입력창을 누르면 로그인 창이 열리고 로그인하면 바로 쓸 수 있다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | 입력창을 누르거나 Enter를 누르거나 보내기 버튼을 누르면 로그인 창이 열린다 |
| 화면 | 로그인하면 커서가 입력창으로 돌아온다 |
| 바뀐 것 | `Composer` — 로그인하기 전에도 입력창에 들어갈 수 있다. 글은 쓸 수 없다 |
| 바뀐 것 | `Workbench` — 로그인 창을 여는 함수를 `SecondarySideBar`와 `CodexChat`에 넘긴다 |

## 흐름

```
로그인하지 않은 사용자: 입력창을 누르거나 Enter를 누른다
 → Composer: handleSignIn()
 → Workbench: signInFlow.open()으로 로그인 창을 연다

사용자: 이메일로 로그인한다
 → Composer: isSignedIn이 true가 되면 입력창에 커서를 둔다
 → 바로 메시지를 쓴다                    (창을 닫으면 아무 일도 없다)
```

## 핵심 컴포넌트·함수

### `Composer`

- `disabled` 대신 `readOnly`를 쓰는 이유: `disabled`면 누르거나 Tab으로 들어올 수 없어서 로그인 창을 열 수 없다.
- 로그인하기 전에 보내기 버튼을 켜 두는 이유: 버튼이 꺼져 있으면 입력창에서 Enter를 눌러도 폼이 보내지지 않는다.

```tsx
readOnly={isSending || !isSignedIn}
onClick={isSignedIn ? undefined : handleSignIn}
```

## 한계·다음 이슈

- Google로 로그인하면 페이지가 새로 열려서 커서가 입력창으로 돌아오지 않는다.
- 익명 전체 채팅의 신고와 금칙어 별표 처리는 만들지 않았다.
