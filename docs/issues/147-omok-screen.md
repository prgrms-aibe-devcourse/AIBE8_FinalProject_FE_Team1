# #147 오목 게임 화면이 임시 화면이라 둘 수 없다

- 이슈: #147 · 담당: 영서 · 작성일: 2026-12-14

## 한 줄 요약

Extensions에서 오목을 열면 나무 바둑판이 나오고, 한 화면에서 흑·백을 번갈아 두며 서버(BE 오목 API)와 판을 주고받는다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | 웹 페이지 탭 `localhost:5173/omok`: 위쪽 차례·[무르기]·[기권]·[새 판] / 바둑판 / 오른쪽 대국자·기보·설정 |
| 새 컴포넌트 | `OmokScreen` — 오목 화면 전체, 결과 팝업, ⌘/Ctrl+Z·Esc |
| 새 컴포넌트 | `OmokBoard` — SVG 바둑판 (줄·좌표·화점·돌·마지막 수·이긴 줄·미리 보이는 돌·수 번호) |
| 새 훅·함수 | `useOmokGame` — 판을 받아 들고 있고, 두기·무르기·기권·새 판 요청 |
| 새 훅·함수 | `omokSound` — 돌 소리, 승리 소리 (Web Audio, 소리 파일 없음) |
| api | `api/game.ts` — `POST /api/public/omok/games`, `GET .../{id}`, `POST .../{id}/moves`·`undo`·`resign` |
| 바뀐 것 | `GameScreen` — 오목이면 `OmokScreen`을 그린다 |
| 바뀐 것 | `useStoredState` — `isBoolean`, `isString` 추가 |

## 흐름

```
사용자: Extensions → 오목
 → GameScreen → OmokScreen
 → useOmokGame: 기억해 둔 판 번호(readme.omok.gameId)가 있으면 GET, 없거나 서버에서 사라졌으면 새 판 POST
 → 화면: 받은 판을 그림 ("판을 불러오는 중..." → 바둑판)

사용자: 교차점 클릭
 → OmokBoard: 마우스 위치 → 가장 가까운 교차점 (row, col)
 → useOmokGame.placeStone: POST .../moves { stone: 지금 차례, row, col }
      실패하면 → 서버 문장을 판 아래 빨간 글씨 (예: "이미 돌이 있는 자리입니다.")
 → 받은 판 전체로 바꾸기 → 돌 소리. 이 수로 끝났으면 결과 팝업 + 승리 소리
```

## 핵심 컴포넌트·함수

### `useOmokGame()`

- 하는 일: 서버가 준 판 전체를 들고 있고, 모든 요청을 `request()` 하나로 보낸다 (겹친 요청 막기 → 보내기 → 받은 판으로 바꾸기 → 실패면 문장 보여 주기)
- 왜: 규칙·승패 판정은 서버가 한다. 화면은 "무엇이 바뀌었나"를 계산하지 않고 받은 판으로 다시 그리기만 한다. 돌 두기 응답이 판 전체라 GET을 따로 부르지 않는다

```ts
const nextGame = await send()
setGame(nextGame)
setErrorMessage('')
```

### `OmokBoard`

- 하는 일: 판을 SVG로 그리고, 클릭 위치를 교차점으로 바꾼다
- 왜: SVG `viewBox`로 그리면 칸 크기에 맞춰 저절로 커지고 줄어든다 (작은 창 #148에서 그대로 쓴다). 화면 크기와 SVG 좌표 크기가 달라서 비율을 곱한 뒤 칸 간격으로 나눠 반올림한다

```ts
const scale = fullSize / rect.width
const col = Math.round(((event.clientX - rect.left) * scale - PADDING) / GAP)
```

## 헷갈리기 쉬운 것

- 처음 판 번호는 `useRef`로 한 번만 읽고, 판이 바뀔 때마다 저장하는 일은 따로 `useEffect`가 한다. 한 effect에서 읽고 쓰면 판 번호가 바뀔 때마다 판을 다시 받는다
- ⌘/Ctrl+Z는 화면 전체가 아니라 오목 화면(`tabIndex={0}`)에 포커스가 있을 때만 무른다. 판을 누르면 포커스가 온다
- 바둑판·돌은 색 테마와 상관없이 나무색이고, 바깥(버튼·패널)은 `--vscode-*` 색을 따른다

## 한계·다음 이슈

- 작은 창(360×270)과 좁은 에디터에 맞추기: #148. 지금은 탭과 작은 창이 각자 판을 받아서 한쪽에서 둔 수는 다른 쪽을 다시 열어야 보인다
- 한 화면 2인이라 지금 차례 색으로 둔다. 실시간 대전에서는 서버가 정한 내 색으로 둔다
- 3-3 금지: BE #158
