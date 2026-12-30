# #375 1:1 대화 목록에 마지막 메시지와 시각 보여 주기

- 이슈: #375 · 담당: 현정 · 작성일: 2026-12-31

## 한 줄 요약

1:1 대화 목록의 닉네임 아래에 마지막 메시지를 보여 주고 오른쪽에 지난 시간을 적는다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 바뀐 타입 | `ChatRoom`과 `ChatPartner` — `lastMessage` 추가 |
| 바뀐 화면 | `ClaudeCodeChat.tsx`의 `FriendList` — 마지막 메시지와 시각 표시 |

## 흐름

```
GET /api/chat/rooms → useChatRooms → toChatPartners() → FriendList
     ① 마지막 메시지를 한 줄로 보여 주고 길면 …으로 줄인다
     ② formatPostTime()으로 지난 시간을 적는다. 1분마다 다시 계산한다
새 메시지가 옴 → reloadRooms() → 목록이 바뀐다
```

## 헷갈리기 쉬운 것

- 아직 대화하지 않은 친구는 `lastMessage`가 없어서 닉네임만 보인다.
- 가려진 메시지는 서버가 준 안내 문구가 보인다.
- 백엔드 #459가 먼저 배포되어야 한다. 그 전에는 닉네임만 보인다.
