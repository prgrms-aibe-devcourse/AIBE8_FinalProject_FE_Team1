# #328 Claude Code 탭 이름 옆에 안 읽은 1:1 메시지 수 보여 주기

- 이슈: #328 · 담당: 현정 · 작성일: 2026-12-30

## 한 줄 요약

모든 1:1 대화방의 안 읽은 메시지 수를 더해 Claude Code 탭 이름 옆에 배지로 보여 준다. Codex 탭을 보는 동안에도 바로 늘어난다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | `SecondarySideBar` — Claude Code 탭에 배지를 그린다. 모양은 Codex 탭과 같다 |
| 훅 | `useChatRooms(memberId, isChatOpen)` — `SecondarySideBar`가 부른다. Claude Code 탭을 보지 않는 동안 1:1 채팅에 연결한다 |
| 함수 | `countUnreadMessages()` — 모든 대화방의 안 읽은 메시지 수를 더한다 |

## 흐름

```
AI agent 창을 연다 → SecondarySideBar → useChatRooms: 대화방 목록을 받는다 → 배지
 ├ Codex 탭을 본다
 │    useChatRooms가 1:1 채팅에 연결한다 → 새 메시지 → 목록을 다시 받는다 → 배지가 늘어난다
 └ Claude Code 탭을 본다
      useChatRooms는 연결을 끊는다. useFriendChatMessages가 연결한다
      → 새 메시지가 오거나 읽으면 reloadRooms() → 배지가 바뀐다
로그아웃 → 목록을 지우고 연결을 끊는다
```

## 헷갈리기 쉬운 것

- Claude Code 탭을 보고 있어도 배지가 보인다. 다른 친구가 보낸 메시지가 남아 있을 수 있어서다. Codex 탭의 배지는 그 탭을 보는 동안 0이다.
- 1:1 연결은 두 곳에서 하지만 동시에 하지 않는다. `isChatOpen`으로 한쪽만 연결한다.
- 새 메시지를 받아도 화면에서 1을 더하지 않고 서버에서 목록을 다시 받는다. 읽은 위치는 서버가 알고 있다.

## 한계·다음 이슈

- AI agent 창을 닫으면 1:1 새 메시지가 와도 알 수 없다. 창을 여는 버튼의 배지는 전체 채팅만 센다.
