# #266 익명 전체 채팅 새 메시지 배지

- 이슈: #266 · 담당: 현정 · 작성일: 2026-12-27

## 한 줄 요약

Codex 탭을 보고 있지 않을 때 온 메시지 개수가 배지로 보인다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | Claude Code 탭을 보는 동안에는 Codex 탭에 배지가 보인다 |
| 화면 | AI agent 창을 닫은 동안에는 제목 줄 오른쪽의 여는 버튼에 배지가 보인다 |
| 새 컴포넌트 | `CountBadge` — 개수를 적는 배지. 0이면 그리지 않고 99를 넘으면 `99+`로 적는다 |
| 새 훅 | `useUnreadChatCount` — 보지 않은 메시지 개수를 센다 |
| 새 함수 | `addUnreadMessages` — 받은 메시지 가운데 보지 않은 것만 넣는다 |
| 바뀐 것 | `Workbench` — 개수를 `TitleBar`와 `SecondarySideBar`에 넘긴다 |

## 흐름

```
사용자: 창을 닫거나 Claude Code 탭을 본다
 → useUnreadChatCount → connectChat(): 새 메시지를 받기 시작한다
 → 처음 받은 최신 메시지까지는 본 것으로 여긴다

다른 사람: 메시지를 보낸다
 → addUnreadMessages(): 보지 않은 메시지에 넣는다   (이미 넣은 메시지는 세지 않는다)
 → 창이 닫혀 있으면 TitleBar에, 열려 있으면 Codex 탭에 개수가 보인다

사용자: Codex 탭을 연다
 → useUnreadChatCount: 연결을 끊고 배지를 지운다
 → CodexChat: 여기서부터 메시지를 직접 받는다
```

로그인하지 않아도 배지가 보인다.
소리는 내지 않는다. (POL-CHAT-06)

## 핵심 컴포넌트·함수

### `useUnreadChatCount()`

- 하는 일: Codex 탭을 보고 있지 않을 때만 연결해서 개수를 센다.
- Codex 탭을 볼 때 연결하지 않는 이유: `CodexChat`이 이미 연결한다. 그래서 채팅 연결은 늘 하나다.

### `addUnreadMessages()`

- 하는 일: 본 메시지와 이미 넣은 메시지를 빼고 넣는다.
- 왜: 연결이 끊겼다가 다시 연결될 때마다 최신 50개를 또 받는다. 그대로 더하면 같은 메시지를 두 번 센다.

```ts
received
  .filter((message) => message.id > unread.seenId)
  .reduce(addChatMessage, unread.messages)
```

## 다른 사람이 쓰는 법

- 개수 배지가 필요하면 `<CountBadge count={개수} />`를 쓴다. 놓는 자리는 쓰는 쪽 CSS에서 정한다.

## 한계·다음 이슈

- 채팅을 열지 않은 사람도 사이트를 열어 두면 채팅 WebSocket에 연결된다. 배지를 띄우려면 메시지를 받아야 하기 때문이다.
- 새로고침하면 배지가 0부터 다시 시작한다. 어디까지 읽었는지 저장하지 않는다.
- 연결이 끊긴 동안 50개 넘게 쌓이면 50개만 센다.
- 연결 끊김 표시(#267)와 로그인 창(#268)은 만들지 않았다.
