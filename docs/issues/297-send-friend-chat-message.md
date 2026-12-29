# #297 Claude Code 탭에서 친구에게 1:1 메시지 보내기

- 이슈: #297 · 담당: 현정 · 작성일: 2026-12-29

## 한 줄 요약

Claude Code 탭에서 고른 친구에게 메시지를 보내면 대화 맨 아래에 내 말풍선으로 보인다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | `ClaudeCodeChat`의 `Composer` — 잠긴 입력창을 열고 Enter와 보내기 버튼으로 보낸다 |
| 훅 | `useFriendDrafts` — 쓰던 글과 보내는 상태와 실패 이유를 친구마다 따로 보관한다 |
| 훅 | `useFriendChatMessages` — `sendMessage()`를 추가했다 |
| API | `sendFriendChatMessage()` — `POST /api/chat/friends/{memberId}/messages` (BE #393) |
| 계산 | `getDraft()`, `changeDraft()`, `canSend()` — 친구별 글을 찾고 바꾸고 보낼 수 있는지 정한다 |
| 바뀐 것 | `addChatMessage()` — 익명 채팅과 1:1 채팅의 메시지를 모두 받는다 |

## 흐름

```
사용자: 친구를 고른다
 → useFriendChatMessages(friendId): 대화를 받는다   (받기 전까지 입력창이 잠겨 있다)

사용자: 글을 쓰고 Enter나 보내기 버튼을 누른다
 → Composer → useFriendDrafts의 send()              (빈 메시지이거나 보내는 중이면 멈춘다)
 → useFriendChatMessages의 sendMessage()
 → POST /api/chat/friends/{memberId}/messages
 → 성공: 저장된 메시지를 대화에 넣고 입력창을 비운다
 → 실패: 입력창 위에 이유를 보여 주고 쓴 글을 남긴다

사용자: 보내는 중에 다른 친구로 바꾼다
 → 응답이 와도 지금 보는 대화에는 넣지 않는다
 → 처음 친구를 다시 고르면 보낸 메시지나 실패 이유가 보인다
```

## 핵심 컴포넌트·함수

### `useFriendDrafts()`

- 하는 일: 친구의 회원 번호마다 쓰던 글과 보내는 상태와 실패 이유를 보관한다.
- 왜: 값을 하나만 두면 친구를 바꿨을 때 앞 친구에게 쓴 글이 다른 친구의 입력창에 남는다.

```ts
await onSend(friendId, draft.content.trim())
change(friendId, { content: '', isSending: false })
```

### `sendMessage()`

- 하는 일: 메시지를 보내고 응답으로 받은 메시지를 대화에 넣는다.
- 왜: 응답을 기다리는 사이에 친구가 바뀔 수 있어서 지금 고른 친구가 받는 친구와 같을 때만 넣는다.

```ts
if (openFriendIdRef.current === receiverId) {
  setMessages((current = []) => addChatMessage(current, sent))
}
```

## 헷갈리기 쉬운 것

- `openFriendIdRef`는 state가 아니라 ref다. 보내기 함수는 누른 순간의 state를 기억하므로 응답이 왔을 때 바뀐 친구를 알려면 ref를 읽어야 한다.
- `addChatMessage<T extends { id: number }>`의 `T`는 제네릭이다. `id`가 있는 메시지면 어떤 모양이든 받고 같은 모양으로 돌려준다.
- 보내는 동안 입력창은 `disabled`가 아니라 `readOnly`다. `disabled`로 바꾸면 커서가 사라져 이어서 쓸 수 없다.

## 한계·다음 이슈

- 이전 메시지 더 보기와 실시간 받기는 각각 다음 이슈에서 만든다.
- 탭을 바꾸거나 창을 닫으면 쓰던 글과 실패 이유가 지워진다.
- 서버가 저장한 뒤 응답만 끊기면 실패로 보인다. 다시 보내면 같은 메시지가 두 번 저장된다.
