# #318 Claude Code 탭에 1:1 대화방 목록과 안 읽은 메시지 수 보여 주기

- 이슈: #318 · 담당: 현정 · 작성일: 2026-12-30

## 한 줄 요약

친구 목록에서 안 읽은 메시지 수가 보이고 친구를 끊은 상대와 나눈 지난 대화도 열 수 있다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | 목록의 이름 옆에 안 읽은 메시지 수가 보인다. 100개부터는 `99+`다 |
| 화면 | 최근에 대화한 상대가 위에 오고 아직 대화하지 않은 친구가 아래에 온다 |
| 화면 | 친구를 끊은 상대의 대화는 볼 수 있고 입력창은 잠긴다 |
| 새 함수 | `toChatPartners()` — 대화방 목록과 친구 목록을 하나로 합친다 |
| 새 훅 | `useChatRooms()` — 대화방 목록을 받고 읽음을 알린다 |
| api | `GET /api/chat/rooms` — 대화방과 안 읽은 메시지 수 |
| api | `PUT /api/chat/friends/{memberId}/read` — 어디까지 읽었는지 저장한다 |
| 바뀐 것 | `useFriendChatMessages(friendId, onRoomsChange)` — 대화방 목록이 바뀌었을 수 있으면 `onRoomsChange`를 부른다 |

## 흐름

```
사용자: Claude Code 탭을 연다
 → useFriends + useChatRooms → toChatPartners(): 목록 하나로 합쳐 배지와 함께 그린다

대화를 연다 / 보고 있는 친구의 새 메시지가 온다
 → readMessages(): 상대가 보낸 마지막 메시지 번호를 서버에 알린다
 → reloadRooms(): 목록을 다시 받는다. 배지가 사라진다

다른 대화에 새 메시지가 온다 / 연결이 다시 된다
 → onRoomsChange → reloadRooms(): 그 상대의 배지가 늘어난다
```

## 핵심 컴포넌트·함수

### `reloadRooms()`

- 하는 일: 대화방 목록을 서버에서 다시 받는다.
- 왜: 화면에서 개수를 직접 더하면 다시 연결할 때 서버의 수와 어긋날 수 있다. 메시지가 이어서 오면 조회가 겹치므로 번호를 매겨 늦게 온 앞 응답을 버린다.

```ts
const request = ++lastRequestRef.current
const received = await getChatRooms().catch(() => undefined)
if (request === lastRequestRef.current) {
  setRooms((current) => received ?? current ?? [])
}
```

### `isUnfriended`

- 하는 일: 고른 상대가 지금 친구 목록에 없으면 입력창을 잠그고 이유를 적는다.
- 왜: 서버는 친구인지 따로 알려 주지 않는다. 친구 목록에 없으면 친구가 아니다.

## 다른 사람이 쓰는 법

- `useFriendChatMessages()`에 넘기는 `onRoomsChange`는 `useCallback`으로 만든 함수여야 한다. 바뀔 때마다 WebSocket을 다시 연결한다.

## 헷갈리기 쉬운 것

- 대화를 열어 둔 동안 온 메시지는 위로 올려 읽는 중이어도 읽은 것으로 저장한다.
- 대화방 목록을 받지 못하면 배지 없이 친구 목록만 보인다. 실패 문구는 띄우지 않는다.
- 탈퇴한 상대는 서버가 닉네임을 `null`로 주므로 `탈퇴한 사용자`로 보여 준다.

## 한계·다음 이슈

- Claude Code 탭을 보고 있을 때만 새 메시지를 안다. 탭 이름 옆의 배지는 없다.
- 상대가 친구를 끊은 것은 목록을 열거나 탭을 다시 열어야 안다. 그 전에 보내면 서버가 거절하고 이유가 보인다.
- 채팅방 나가기는 #319에서 만든다.
