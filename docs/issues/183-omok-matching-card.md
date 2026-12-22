# #183 오목 매칭 화면을 판 위 카드로 바꾸고 매칭 취소 넣기

- 이슈: #183 · 담당: 영서 · 작성일: 2026-12-21

## 한 줄 요약

처음 화면을 제목 + 빈 판 + 오른쪽 "대국" 카드로 바꾸고, 카드의 버튼이 [대국 상대 찾기] → 상대를 찾는 중(기다린 시간) + [매칭 취소] → 상대를 찾았습니다로 바뀐다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | 기본: 큰 파란 [대국 상대 찾기]. 찾는 중: 파란 상자(도는 돌 · "상대를 찾는 중..." · 1초씩 오르는 "00:12") + [매칭 취소]. 찾음: 초록 상자(체크 · "곧 대국이 시작됩니다" · 멈춘 시간) 1.5초 뒤 판으로 |
| 새 컴포넌트 | `OmokLobby` — 처음 화면. 판이 없을 때와 매칭 직후 잠깐 |
| 새 함수 | `cancelOmokMatch` — 바로 기본 상태로 돌아가고 서버에 `CANCEL`을 보낸다 |
| api | 웹소켓 메시지 `{"type":"CANCEL"}` (BE #269). 답장은 없다 |
| 바뀐 것 | `omokBattleStore` — `waitingStartedAt`·`matchedAt`. `useOmokBattle` — `waitingSeconds`, `isMatchFoundShown`. `theme.css` — `--vscode-testing-iconPassed`(초록) |

## 흐름

```
사용자: [대국 상대 찾기]
 → findOmokMatch: phase = waiting, waitingStartedAt = 지금, MATCH 보냄
 → 화면: 찾는 중 상자. useOmokBattle이 기다리는 동안 시계를 돌려 "00:12"를 센다
사용자: [매칭 취소]
 → cancelOmokMatch: phase = idle (바로 기본 버튼), CANCEL 보냄
 → 서버: 대기 줄에서 뺀다. 이미 매칭됐으면 아무 일도 하지 않고, 화면은 이어서 오는 MATCHED로 그 판을 보여 준다
상대가 들어옴 (MATCHED)
 → matchedAt = 지금 (시간이 멈춘다), 판이 생김
 → useOmokBattle: 판이 없다가 생겼으니 isMatchFoundShown = true → 초록 상자, 1.5초 뒤 false → 판 화면
```

## 핵심 컴포넌트·함수

### `cancelOmokMatch()`

- 하는 일: 기다리는 중일 때만 기본 상태로 돌리고 `CANCEL`을 보낸다
- 왜 답장을 기다리지 않나: 취소는 대부분 바로 끝난다. 취소가 닿기 직전에 매칭됐다면 서버는 그 판을 대국 중으로 보므로, 늦게 오는 MATCHED를 그대로 받아 판을 보여 주는 것이 서버와 맞다

### `isMatchFoundShown` (`useOmokBattle`)

- 하는 일: 판이 없다가 생긴 순간 true, 1.5초 뒤 false. 그동안 `OmokScreen`은 판 대신 `OmokLobby`를 그린다
- 탭과 작은 창을 오가며 화면이 새로 그려질 때는 판이 이미 있어서(바뀐 것이 아니라) 다시 뜨지 않는다

## 다른 사람이 쓰는 법

- 초록(성공) 색은 `var(--vscode-testing-iconPassed)`. VSCode 테마 키와 같은 이름으로 세 테마에 넣었다

## 헷갈리기 쉬운 것

- `steps(1, end)`: 키프레임 사이를 서서히 바꾸지 않고, 다음 키프레임 지점에서 한 번에 바꾼다 (점 세 개)
- `font-variant-numeric: tabular-nums`: 숫자 폭을 같게 해서 "00:11" → "00:12"로 바뀔 때 글자가 흔들리지 않는다

## 한계·다음 이슈

- 초록 상자를 보는 1.5초 동안에도 흑의 첫 수 시간(30초)은 흐른다 (서버가 매칭 순간부터 센다)
- 작은 창(360×270)에서는 제목과 판을 숨기고 "대국" 카드만 보인다
