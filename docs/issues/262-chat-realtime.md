# #262 Codex 탭에서 익명 전체 채팅 새 메시지 실시간 받기

- 이슈: #262 · 담당: 현정 · 작성일: 2026-12-27

## 한 줄 요약

Codex 탭을 열어 두면 다른 사람이 보낸 메시지가 바로 보인다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | 새 메시지가 목록에 바로 들어온다. 비로그인도 받는다 |
| 화면 | 위로 올려 읽는 중이면 새 메시지가 와도 스크롤이 그대로 있다 |
| 새 함수 | `connectChat` — 연결하고 끊기면 다시 연결한다 |
| 새 함수 | `addChatMessage` · `applyLatestMessages` — 메시지를 목록에 넣는다 |
| 새 함수 | `toSocketUrl` — WebSocket 주소를 만든다. 오목 코드에 있던 것을 꺼내 같이 쓴다 |
| api | `/api/public/chat/ws` — 새 메시지를 받는 WebSocket (BE #369) |

## 흐름

```
사용자: Codex 탭을 연다
 → useChatMessages → connectChat()
     ① GET /api/public/chat/messages   (실패하면 실패 문구를 보인다)
     ② /api/public/chat/ws에 연결한다
     ③ 연결되면 최신 메시지를 한 번 더 조회해 ①과 ② 사이에 온 것을 채운다

다른 사람: 메시지를 보낸다
 → connectChat: WebSocket으로 메시지 하나를 받는다
 → addChatMessage(): 같은 id가 없으면 id 순서에 맞게 넣는다
 → CodexChat: 맨 아래를 보고 있었으면 새 메시지까지 내린다

연결이 끊긴다
 → connectChat: 1초, 2초, 4초…(최대 30초) 뒤에 다시 연결하고 ③을 한다

사용자: 다른 탭으로 옮기거나 창을 닫는다
 → 연결을 닫고 다시 연결하지 않는다
```

## 핵심 컴포넌트·함수

### `connectChat()`

- 하는 일: 메시지를 받기 시작하고 멈추는 함수를 돌려준다.
- 연결될 때마다 조회하는 이유: 서버는 끊긴 동안의 메시지를 다시 보내지 않는다.
- 조회에 실패하면 연결을 닫는 이유: 그대로 두면 빠진 메시지가 있는 줄 모른다. 닫으면 다시 연결하면서 또 조회한다.

```ts
opened.onopen = () => {
  loadLatest().then(
    () => { failedCount = 0 },
    () => opened.close(),
  )
}
```

### `addChatMessage()`

- 하는 일: 메시지 하나를 목록에 넣는다.
- `id`를 비교하는 이유: 내가 보낸 메시지는 보내기 응답과 WebSocket으로 두 번 온다.
- 정렬하는 이유: 거의 동시에 보낸 메시지는 순서가 뒤바뀌어 도착할 수 있다.

### `applyLatestMessages()`

- 하는 일: 조회한 최신 메시지 50개를 목록에 반영한다.
- 옛 메시지를 버리는 이유: 끊긴 동안 50개 넘게 쌓이면 사이가 빈다. 빈 곳이 있는 목록 대신 최신 50개를 보여 준다.

## 헷갈리기 쉬운 것

- `useLayoutEffect`: 화면에 넣은 직후 눈에 보이기 전에 실행된다. `useEffect`는 그보다 늦게 실행될 수 있어서 그 사이에 스크롤 위치를 잘못 잴 수 있다.
- 개발 서버에서는 콘솔에 `WebSocket is closed before the connection is established`가 한 번 뜬다. StrictMode가 화면을 두 번 그려 보면서 첫 연결을 바로 닫기 때문이다.

## 한계·다음 이슈

- 운영 서버에는 BE #369가 `main`에 배포되어야 실시간으로 받는다. 그 전에는 지금처럼 조회와 보내기만 된다.
- 운영 서버의 nginx가 `/api/public/chat/ws`를 통과시키는지는 배포한 뒤 확인한다.
- 금칙어 별표 처리와 7일 지난 메시지 삭제와 1:1 채팅은 만들지 않았다.
