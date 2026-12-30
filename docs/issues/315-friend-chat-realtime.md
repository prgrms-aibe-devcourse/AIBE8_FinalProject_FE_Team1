# #315 Claude Code 탭에서 1:1 새 메시지 실시간으로 받기

- 이슈: #315 · 담당: 현정 · 작성일: 2026-12-30

## 한 줄 요약

친구가 보낸 1:1 메시지가 대화를 다시 열지 않아도 바로 보인다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | Claude Code 탭의 대화 맨 아래에 새 메시지가 바로 보인다 |
| 새 함수 | `keepSocketConnected()` — 연결을 열어 두고 끊기면 다시 연결한다 |
| 새 함수 | `mergeLatestMessages()` — 조회한 최신 메시지를 보던 목록에 합친다 |
| 새 함수 | `isWithFriend()` — 받은 메시지가 보고 있는 친구와 나눈 것인지 확인한다 |
| 새 함수 | `isAtBottom()` — 대화의 맨 아래를 보고 있는지 확인한다 |
| api | `WS /api/chat/friends/ws?token=` — 내 1:1 새 메시지를 모두 받는다 |
| 바뀐 것 | `connectChat()` — 다시 연결하는 부분을 `keepSocketConnected()`로 옮겼다. Codex 탭의 동작은 같다 |
| 바뀐 것 | `Conversation` — 위로 올려 읽는 중에는 새 메시지가 와도 스크롤을 움직이지 않는다 |

## 흐름

```
사용자: 로그인하고 Claude Code 탭을 연다
 → useFriendChatMessages → keepSocketConnected()
     ① openFriendChatSocket(): 토큰을 새로 받아 연결한다
     ② 연결되면 고른 친구의 최신 메시지를 조회해서 합친다   (고른 친구가 없으면 건너뛴다)
     ③ 새 메시지가 오면 isWithFriend()로 고른 친구의 것만 목록에 넣는다
 → Conversation: 맨 아래를 보고 있었으면 새 메시지까지 내린다

연결이 끊긴다 (서버가 15분마다 닫음, 네트워크 끊김, 토큰을 받지 못함)
 → 1초, 2초, 4초…(최대 30초) 뒤에 ①부터 다시 한다

로그아웃하거나 다른 탭으로 간다
 → disconnect(): 연결을 닫고 다시 연결하지 않는다
```

## 핵심 컴포넌트·함수

### `keepSocketConnected()`

- 하는 일: 연결을 만들고 끊기면 간격을 늘리며 다시 만든다.
- 왜: Codex 탭과 Claude Code 탭의 다시 연결 규칙이 같다. 두 벌로 만들지 않으려고 `connectChat()`에서 꺼냈다.

```ts
const connect = () => {
  retryTimer = undefined
  openSocket().then(listen, retryLater)
}
```

### `openFriendChatSocket()`

- 하는 일: Access Token을 새로 받아 주소에 붙이고 연결한다.
- 왜: 토큰이 만료되어 거절됐는지 서버가 꺼졌는지 브라우저가 구분할 수 없다. 그래서 연결할 때마다 새로 받는다.

```ts
url.searchParams.set('token', await reissueAccessToken())
return new WebSocket(url)
```

### `mergeLatestMessages()`

- 하는 일: 조회한 최신 50개를 보던 목록에 합친다. id가 같은 메시지는 한 번만 넣는다.
- 왜: 끊긴 동안 50개 넘게 쌓였으면 그 사이가 빈다. 이때는 앞의 메시지를 버려서 중간이 빈 대화를 보여 주지 않는다.

## 다른 사람이 쓰는 법

- 받기만 하는 WebSocket이 더 필요하면 `keepSocketConnected()`에 `openSocket`과 `onConnected`와 `onMessage`를 넘긴다.
- 화면이 사라질 때 돌려받은 `disconnect()`를 꼭 부른다.

## 헷갈리기 쉬운 것

- 친구를 바꿔도 연결은 그대로다. 서버가 내 모든 1:1 메시지를 연결 하나로 보낸다.
- 개발 서버에서는 탭을 열 때 연결이 두 번 생기고 하나가 바로 닫힌다. React StrictMode가 `useEffect`를 두 번 실행하기 때문이다. 배포한 화면에서는 한 번만 생긴다.

## 한계·다음 이슈

- Claude Code 탭을 보고 있을 때만 받는다. 안 읽은 메시지 수는 다음 이슈에서 만든다.
- 이전 메시지 더 보기는 다음 이슈에서 만든다.
- 연결이 끊겨 있어도 Codex 탭과 달리 화면에 알리지 않는다.
