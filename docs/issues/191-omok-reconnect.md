# #191 오목 대전 연결 끊김 뒤 이어서 두기

- 이슈: #191 · 담당: 영서 · 작성일: 2026-12-22

## 한 줄 요약

대국 중에 연결이 끊기거나 새로고침해도 30초 안에 돌아오면 두던 판을 이어서 둔다. 상대가 끊기면 "상대 연결 끊김 N초"가, 상대가 돌아오지 않아 이기면 "연결 끊김승"이 보인다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| api | WebSocket `RESUMED` (내 색, 두 대국자, 판 전체). 판(`OmokGame`)에 `reconnectDeadlines`, `disconnected` (BE #178) |
| 새 함수 | `resumeOmokBattle` — 오목 화면이 열릴 때 서버에 접속한다. 두던 대국이 있으면 서버가 `RESUMED`를 준다 |
| 새 함수 | `reconnectUntil` — 두는 중에 끊기면 30초 동안 3초 간격으로 다시 연결해 본다 |
| 화면 | 위쪽 상태 줄: 상대가 끊겼으면 "상대 연결 끊김 N초" |
| 화면 | 결과: "백 연결 끊김승", "흑이 연결이 끊긴 뒤 30초 안에 돌아오지 않았습니다." |
| 지운 것 | `OMOK_GAME_OVER_EXCEPTION`(BE에서 삭제), `isStuckInOtherGame`과 [진행 중인 대국 기권하기] 버튼 |

## 흐름

```
오목 화면 열림 → useOmokBattle useEffect([]) → resumeOmokBattle → connect()
     → 두던 대국이 있으면 서버가 BOARD, RESUMED를 보낸다
          → handleMessage(RESUMED): myStone, players, game을 받은 값으로 (가진 판이 더 새것이면 판은 그대로)
     → 대국이 없으면 아무것도 오지 않는다. 비로그인·서버 꺼짐이면 조용히 넘어간다

두는 중에 내 연결이 끊김 → handleClose
     → "연결이 끊겨 다시 연결하는 중입니다." → reconnectUntil(지금 + 30초)
          → 연결되면 서버가 RESUMED로 판을 준다 (문구도 지워진다)
          → 실패하면 3초 뒤 다시. 30초 안에 못 하면 처음 화면 + "대국이 끝났거나 연결이 끊겼습니다."

상대 연결이 끊김 → BOARD(reconnectDeadlines: { 상대 색: 시각 })
     → useOmokBattle opponentReconnectSeconds → 상태 줄에 "상대 연결 끊김 N초"
     → 30초 안에 오면 BOARD(reconnectDeadlines: {}) → 문구가 사라진다
     → 안 오면 BOARD(disconnected: true) → 결과 팝업 "연결 끊김승"
```

## 핵심 컴포넌트·함수

### `reconnectUntil(giveUpAt, generation)`

- 하는 일: 다시 연결하다 실패하면 3초 뒤 또 해 본다. 서버가 기다리는 30초가 지나면 그만둔다
- 왜 한 번이 아니라 여러 번: 네트워크가 끊긴 직후에는 아직 돌아오지 않았을 때가 많다. 바로 한 번만 해 보면 서버가 기다려 주는데도 판을 잃는다
- 왜 `generation`을 넘기나: 기다리는 사이 회원이 바뀌면(`resetOmokBattle`) 이전 회원의 판을 다시 잡지 않는다

### `handleMessage`의 `RESUMED`

- 하는 일: 내 색과 대국자는 늘 받고, 판은 가진 것보다 옛것이 아닐 때만 받는다
- 왜: 서버는 BOARD를 먼저 보내고 대국자를 찾은(DB) 뒤 RESUMED를 보낸다. 그사이 상대가 두면 RESUMED의 판이 더 옛것이다

## 헷갈리기 쉬운 것

- 새로고침으로 이어받은 판은 매칭 시각(`matchedAt`)이 없어서 "상대를 찾았습니다" 카드를 띄우지 않는다
- 대국 중에 [대전 찾기]를 눌러 온 `OMOK_ALREADY_PLAYING_EXCEPTION`은 무시한다. 접속하자마자 온 RESUMED로 그 판을 이미 보고 있다

## 한계·다음 이슈

- 끊긴 사이 판이 끝났으면 다시 연결해도 RESUMED가 오지 않는다. 화면은 두는 중인 판을 들고 있다가, 다음 동작에서 `OMOK_NOT_PLAYING_EXCEPTION`을 받고 처음 화면으로 간다
- 오목 화면이 닫혀 있으면 접속하지 않는다. 새로고침 뒤에는 오목 탭을 다시 열어야 판이 이어진다
