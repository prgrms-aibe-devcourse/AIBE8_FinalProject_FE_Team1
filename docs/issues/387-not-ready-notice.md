# #387 아직 없는 기능을 누르면 개발 중 알림 보여 주기

- 이슈: #387 · 담당: 영서 · 작성일: 2026-12-31

## 한 줄 요약

실제 기능처럼 보이는데 아직 없는 버튼을 누르면 "개발 중인 기능입니다." 알림이 뜬다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | 알림 종, 검색의 대소문자·단어 단위·정규식, 채팅 메시지 아래 복사, 채팅 창 위 New Chat·Show Chats를 누르면 알림이 뜸 |
| 새 함수 | `useNotification`의 `showNotReady` — 개발 중 알림을 띄움 |
| 바뀐 것 | `Notification.isInfo` — 안내 알림은 빨간 오류 아이콘 대신 안내 아이콘으로 보임 |

## 흐름

```
사용자: 아직 없는 버튼 클릭
 → onNotReady → useNotification: showNotReady()
 → 화면: 오른쪽 아래 알림이 5초 동안 보임 (VS Code는 NotificationToast, IntelliJ는 NotificationBalloon)
```

## 핵심 컴포넌트·함수

### `showNotReady()`

- 하는 일: 정해 둔 문구를 안내 알림으로 띄운다
- 왜: 막힌 버튼은 눌러도 반응이 없어 고장으로 보인다. 이미 있는 알림 창을 그대로 썼다

## 다른 사람이 쓰는 법

- 기능처럼 보이는데 아직 없는 버튼에는 `onClick={workbench.notification.showNotReady}`를 넘긴다
- IDE 모양만 흉내 낸 버튼에는 쓰지 않는다. `onClick`을 비우면 지금처럼 막히고 마우스를 올렸을 때만 `개발 중`이 보인다

## 한계·다음 이슈

- 기능을 만들면 `showNotReady`를 실제 동작으로 바꾼다. 알림 목록이 먼저다
