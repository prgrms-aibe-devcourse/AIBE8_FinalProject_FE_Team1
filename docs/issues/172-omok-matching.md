# #172 오목 화면을 매칭 대전으로 바꾸기

- 이슈: #172 · 담당: 영서 · 작성일: 2026-12-21

## 한 줄 요약

오목 탭에서 [대전 찾기]를 누르면 로그인한 다른 사람과 매칭되고, WebSocket으로 실시간 대전한다. 남은 시간, 무르기 요청·수락, 기권, 시간승을 보여 준다. 혼자 두기 REST는 더 부르지 않는다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | 판이 없으면 [대전 찾기] / "상대를 기다리는 중...". 판이 있으면 "내 차례 · 27초", [무르기] [기권] (끝나면 [새 대전]) |
| 화면 | 상대가 무르기를 요청하면 위쪽에 "상대가 무르기를 요청했습니다. [수락] [거절]" |
| 화면 | 결과 팝업에 "백 시간승 — 흑이 3번 연속 시간을 넘겼습니다." 추가. 대국자에 "(나)" |
| api | `api/omokSocket.ts` — `/ws` 접속 주소, 주고받는 메시지 모양(`MATCH`·`MOVE`·`RESIGN`·`UNDO_*` / `MATCHED`·`BOARD`·`ERROR`) |
| 새 파일 | `domains/game/omokBattleStore.ts` — 연결 하나와 서버가 준 판·내 색을 React 바깥에 둔다 |
| 새 훅 | `useOmokBattle` — 스토어를 구독하고, 결과 팝업·소리·기권 두 번 누르기·남은 시간을 더한다 (`useOmokGame` 대신) |
| 바뀐 것 | `api/game.ts` — 혼자 두기 REST 5개 삭제, `OmokGame`에 `deadline`·`timedOut`·`version`·`undoRequestedBy` |
| 바뀐 것 | `OmokBoard` — `canPlace`(내 차례일 때만 미리 보이는 돌) |
| 바뀐 것 | `OmokScreen` — 기보 색·돌 개수를 "홀수 번째 = 흑"이 아니라 판에서 읽는다 (시간 초과로 차례만 넘어가기도 해서) |

## 흐름

```
사용자: [대전 찾기]
 → useOmokBattle.findMatch → omokBattleStore.findOmokMatch: 판 비우고 phase = waiting
 → connect(): reissueAccessToken()으로 새 Access Token → openOmokSocket(ws://…/ws?token=…)
      재발급 실패(로그인 안 함) → "로그인하면 대전할 수 있습니다."
      서버에 닿지 못함            → "오목 서버에 연결하지 못했습니다."
 → MATCH 보냄 → 2명이 모이면 MATCHED { gameId, stone, deadline }
 → 스토어: 빈 판(version 0)을 만들고 내 색 저장 → 화면: "내 차례 · 29초"

사용자: 교차점 클릭 (내 차례일 때만)
 → MOVE 보냄 → 두 사람 모두 BOARD { game } → 스토어: 같은 판이고 version이 크면 바꿈 → 화면 다시 그림
 → useOmokBattle: 판이 PLAYING → 끝남으로 바뀌면 결과 팝업·소리

서버가 보내는 BOARD는 내 수·상대 수·시간 초과·무르기·기권 모두 같은 길로 온다
ERROR { code, message } → 판 아래 빨간 글씨 (보낸 사람에게만 온다)
```

## 핵심 컴포넌트·함수

### `omokBattleStore`

- 하는 일: WebSocket 연결 하나, 서버가 준 판, 내 색, 에러 문장을 들고 있다. 화면은 `useSyncExternalStore`로 구독한다
- 왜 React 바깥인가: 오목 화면은 탭↔작은 창을 오갈 때마다 다시 그려진다(unmount → mount). 연결을 컴포넌트 안에 두면 오갈 때마다 끊겼다 다시 붙고, 서버는 대국 중 연결이 끊긴 것으로 본다

```ts
function isNewer(game: OmokGame) {
  const current = state.game
  if (current === undefined) {
    return true
  }
  return current.id === game.id && game.version > current.version
}
```

- 늦게 도착한 옛 판은 버린다 (BE #259): 같은 판이면 `version`이 클 때만, 다른 판은 새 대전을 찾는 중(판이 비었을 때)에만 받는다. 내 연결이 느려 상대의 첫 수 BOARD가 MATCHED보다 먼저 오면, MATCHED에서는 판을 두고 색만 받는다

### `connect()`

- 하는 일: 연결이 없으면 Access Token을 새로 받아 연다. 여러 번 눌러도 연결은 하나
- 왜 매번 재발급하나: Access Token은 15분이고 서버는 접속할 때 한 번만 확인한다. 브라우저 WebSocket은 Authorization 헤더를 못 붙여 토큰을 주소에 붙인다. `client.ts`(공통 코드)를 고치지 않고 이미 있는 `reissueAccessToken()`을 쓴다

### `useOmokBattle`

- 하는 일: 스토어 값 + 화면에만 필요한 값(결과 팝업, 소리, 기권 두 번 누르기, 0.25초마다 다시 계산하는 남은 시간, 설정)
- 무르기 버튼은 서버 규칙과 같을 때만 켠다: 두는 중 · 상대 차례 · 마지막 돌이 내 것 · 아직 요청 안 함

## 헷갈리기 쉬운 것

- `useSyncExternalStore(subscribe, getSnapshot)`: React 바깥 값을 구독한다. 값이 바뀌면 `getSnapshot`이 새 객체를 돌려줘야 다시 그린다 (그래서 `setState`가 객체를 새로 만든다)
- 남은 시간은 내 컴퓨터 시계로 센다 (`deadline - Date.now()`). 판정은 서버가 한다

## 한계·다음 이슈

- 새로고침하면 화면이 판을 잃는다. 서버에 대국이 남아 [대전 찾기]가 "이미 대국 중입니다"로 막히면 [진행 중인 대국 기권하기]로 끝낸다. 판을 다시 받는 것은 BE #178(연결 끊김 처리)
- 대기 취소 버튼이 없다 (서버에 취소 메시지가 없다. 탭을 닫으면 서버가 대기에서 뺀다)
- 배포 서버는 nginx에 `/ws`(Upgrade 헤더) 설정이 있어야 연결된다
