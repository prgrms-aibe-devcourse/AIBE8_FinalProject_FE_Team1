# #317 Claude Code 탭에서 1:1 이전 메시지 더 보기

- 이슈: #317 · 담당: 현정 · 작성일: 2026-12-30

## 한 줄 요약

1:1 대화를 위로 올리면 이전 메시지를 50개씩 불러와 위에 붙인다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | 맨 위 가까이 올리면 이전 메시지가 붙고 읽던 메시지는 같은 자리에 있다 |
| 화면 | 불러오지 못하면 맨 위에 이유와 `다시 시도` 버튼이 보인다 |
| 새 함수 | `loadOlderMessages()` — `useFriendChatMessages`가 돌려준다. 이전 메시지 50개를 목록 앞에 붙인다 |
| 새 파일 | `isNearTop.ts` — `CodexChat.tsx`에 있던 함수를 옮겨 두 탭이 같이 쓴다 |
| api | `GET /api/chat/friends/{memberId}/messages?cursor=` — `getFriendChatMessages()`가 cursor를 보내고 다음 위치도 돌려준다 |
| 바뀐 것 | `ChatHistory`, `applyLatestMessages()`, `addOlderMessages()` — 1:1 메시지도 받는다. Codex 탭의 동작은 같다 |

## 흐름

```
사용자: 대화를 위로 올린다
 → Conversation.handleScroll(): 맨 위에서 200px 안이면 loadOlderMessages()를 부른다
     ① 받는 중이거나 더 없으면 아무것도 안 한다
     ② cursor로 이전 50개를 조회한다
     ③ 기다리는 사이에 친구를 바꿨으면 버린다
     ④ addOlderMessages()로 목록 앞에 붙이고 cursor를 바꾼다
 → useLayoutEffect: 길어진 높이만큼 스크롤을 내려 읽던 자리를 지킨다

실패한다
 → 이유와 다시 시도 버튼을 보여 준다. 버튼을 누르면 ②부터 다시 한다
```

## 핵심 컴포넌트·함수

### `loadOlderMessages()`

- 하는 일: 이전 메시지를 조회해서 보고 있는 대화의 앞에 붙인다.
- 왜: 받는 중인 표시를 true/false로 두면 앞 친구의 요청이 끝날 때까지 바꾼 친구의 이전 메시지를 부를 수 없다. 그래서 받는 중인 cursor를 담아 둔다.

```ts
if (friendId === undefined || cursor === undefined || loadingCursorRef.current === cursor) {
  return
}
```

### `Conversation`의 `useLayoutEffect`

- 하는 일: 첫 메시지의 id가 작아졌으면 이전 메시지가 붙은 것으로 보고 늘어난 높이만큼 내린다.
- 왜: 앞에 메시지가 붙으면 읽던 메시지가 아래로 밀린다. 브라우저의 자동 맞춤은 `overflow-anchor: none`으로 꺼서 두 번 움직이지 않게 한다.

## 다른 사람이 쓰는 법

- 이전 글을 앞에 붙이는 목록이 더 필요하면 `ChatHistory<메시지 타입>`과 `addOlderMessages()`를 쓴다. 메시지에 `id`가 있어야 한다.

## 헷갈리기 쉬운 것

- 창이 길어 50개로 다 차지 않으면 스크롤하지 않아도 찰 때까지 불러온다.
- `Loading...` 줄은 받는 중이 아니어도 이전 메시지가 남아 있으면 그려 둔다. 받을 때 줄이 생기면 화면이 밀리기 때문이다.
- 실패한 뒤에는 스크롤해도 다시 부르지 않는다. `다시 시도`를 눌러야 한다.

## 한계·다음 이슈

- 연결이 끊긴 동안 50개 넘게 쌓였으면 불러온 이전 메시지를 버리고 최신 50개부터 다시 보여 준다.
- 스크롤을 맞추는 코드가 `CodexChat`과 `ClaudeCodeChat`에 따로 있다.
- 대화방 목록과 안 읽은 메시지 수는 #318에서 만든다.
