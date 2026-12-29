# #293 Claude Code 탭에서 친구를 골라 1:1 대화 조회

- 이슈: #293 · 담당: 현정 · 작성일: 2026-12-29

## 한 줄 요약

Claude Code 탭에서 친구를 고르면 그 친구와 나눈 최신 메시지 50개가 보인다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | `ClaudeCodeChat` — 처음 화면과 친구 목록과 1:1 대화를 보여 준다 |
| 훅 | `useFriendChatMessages` — 친구 한 명과 나눈 메시지를 받는다 |
| API | `getFriendChatMessages()` — `GET /api/chat/friends/{memberId}/messages` (BE #393) |
| 계산 | `toDateLine()`, `toTimeLine()` — 날짜와 시각을 적을 자리를 정한다 |
| 바뀐 것 | `SecondarySideBar` — 입력한 글을 화면에만 쌓던 코드를 지웠다 |

## 흐름

```
사용자: Claude Code 탭을 연다
 → ClaudeCodeChat                          (로그인하지 않으면 안내와 Sign In 버튼)
 → FriendList: useFriends()로 친구를 받는다   (친구가 없으면 안내 문구, 실패하면 실패 문구)

사용자: 친구를 누른다
 → Conversation: useFriendChatMessages(friendId)
 → GET /api/chat/friends/{memberId}/messages
 → MessageList: 오래된 순으로 그린다           (대화가 없으면 안내 문구, 실패하면 실패 문구)
 → 맨 아래로 내려서 가장 새 메시지를 보여 준다

사용자: 제목 줄의 시계 아이콘을 누른다
 → 친구 목록이 열리고 고르면 그 친구와 나눈 대화로 바뀐다

사용자: 제목 줄의 새 대화 아이콘을 누른다
 → 친구를 고르는 처음 화면으로 돌아간다
```

## 핵심 컴포넌트·함수

### `MessageList`

- 하는 일: 내가 보낸 메시지는 오른쪽 말풍선으로 그리고 친구가 보낸 메시지는 왼쪽에 점을 찍어 그린다.
- 왜: 응답에는 내 메시지인지 알려 주는 값이 없다. 그래서 `senderId`를 내 회원 번호와 비교한다.

```tsx
const isMine = message.senderId === memberId
```

### `toTimeLine()`

- 하는 일: 메시지 위에 적을 시각을 돌려준다.
- 왜: 같은 사람이 같은 분에 이어 보낸 메시지마다 같은 시각이 반복되지 않게 한다.

```ts
if (
  previous?.senderId === message.senderId &&
  previous.createdAt.slice(0, 16) === message.createdAt.slice(0, 16)
) {
  return undefined
}
```

### `useFriendChatMessages()`

- 하는 일: 최신 메시지 50개를 받는다.
- 왜: 응답을 기다리는 사이에 다른 친구로 바뀌면 앞 친구의 결과를 버린다.

```ts
.then((received) => {
  if (!isCancelled) {
    setMessages(received)
  }
})
```

## 헷갈리기 쉬운 것

- 시계 아이콘의 클릭은 `stopPropagation()`으로 멈춘다. 멈추지 않으면 목록 밖을 눌렀을 때 닫는 코드가 같은 클릭에 실행되어 목록이 열리자마자 닫힌다.
- `key={memberId}`를 달아서 다른 계정으로 로그인하면 앞 계정이 고른 친구가 지워진다.
- 닉네임은 화면에 보이지 않지만 화면 낭독기가 읽도록 남겨 두었다.

## 한계·다음 이슈

- 입력창은 잠겨 있다. 메시지 보내기와 이전 메시지 더 보기와 실시간 받기는 각각 다음 이슈에서 만든다.
- 새 메시지는 친구를 다시 골라야 보인다.
- 탭을 바꾸거나 창을 닫았다가 열면 처음 화면부터 보인다.
- 친구를 끊은 상대와 나눈 지난 대화는 열 수 없다.
- 제목 줄의 사용법과 책갈피 아이콘은 모양만 있다.
