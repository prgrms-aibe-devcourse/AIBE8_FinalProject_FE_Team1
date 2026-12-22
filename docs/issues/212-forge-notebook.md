# #212 천년의 대장간을 주피터 노트북처럼 위장하기

- 이슈: #212 · 담당: 영서 · 작성일: 2026-12-22

## 한 줄 요약

대장간 화면이 에디터 탭에 Jupyter 노트북이 열린 것처럼 보이고, 강화·팔기·각성은 크게 만든 위젯 버튼으로 누를 때마다 움직인다. Extensions 목록의 오목·대장간에는 위장 모습의 로고를 그렸다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | 탭 4개 → 노트북 셀: 사용법 → `gpu.sync()`(출석) → `ckpts`(무기고 표) → `model.sample()`(무기 그림) → `model.train()`(강화·팔기·각성·대표) → `evaluate()`(결투) → `leaderboard()`(랭킹) → `plot_coverage()`(도감, 접힌 출력) |
| 화면 | 강화 `Train 1 epoch`(가장 큼): 진행 막대 0.7초 → 결과마다 다른 움직임. 팔기 `Delete`(두 번 눌러 확정, 금액이 떠오름), 각성 `Upgrade to v2`(+20일 때 빛이 흐름) |
| 화면 | 결과 로그: `✓ success` · `● no change` · `↓ down` · `✗ crashed` + 줄 끝 한국어 주석 |
| 화면 | Extensions 로고: 오목 = 산점도 그래프, 대장간 = 노트북 셀 + 주황 ▶ |
| 새 컴포넌트 | `NotebookCell`(셀 모양: 번호·▷·코드·출력), `ForgeCheckpointCells`·`ForgeTrainCell`·`ForgeEvaluateCell`·`ForgeLeaderboardCell`·`ForgeCoverageCell`, `GameLogoIcons` |
| 새 파일 | `vscode/forgeNotebookText.ts` — 결과를 노트북 말로 (무기 = checkpoint, 단계 = epoch, 전투력 = score, 골드 = cr) |
| 바뀐 것 | `useForge` — 한국어 알림 문장(`notice`) 대신 결과 기록(`logs: ForgeLogEntry[]`). 버튼 함수는 무기를 받고 결과를 돌려준다 (`enhance(weapon)` → `EnhanceResult`) |
| 지운 것 | `ForgeArmory`·`ForgeDuelPanel`·`ForgeRankingPanel`·`ForgeCollectionPanel`·`Forge.module.css` (탭 화면) |

## 흐름

```
사용자: [Train 1 epoch] 클릭
 → ForgeTrainCell.handleTrain: 진행 막대를 0.7초 동안 10칸 채우면서
 → useForge.enhance(weapon) → POST /api/forge/weapons/{weaponId}/enhance
     (골드 부족 등 409 → logs에 error 한 줄 "RuntimeError: …", 결과 undefined)
 → 둘 다 끝나면: 결과(SUCCESS·KEEP·DOWN·DESTROY)에 맞는 버튼 움직임 재생
 → 화면: 무기고 표·그림·크레딧이 새 값, 로그에 "✓ success · epoch 7 → 8  # 강화 성공"
```

## 핵심 컴포넌트·함수

### `ForgeTrainCell` · `play(element, motion)`

- 하는 일: 버튼마다 한 번 재생하는 움직임(초록 물결·흔들림·보라 빛)을 Web Animations API로 재생한다
- 왜: CSS 클래스를 붙였다 떼는 방식은 같은 결과가 연달아 나오면 다시 재생되지 않는다. `element.animate()`는 누를 때마다 처음부터 재생된다. 움직임을 줄이는 설정이면 재생하지 않는다

```ts
const [result] = await Promise.all([forge.enhance(weapon), wait(TRAIN_MS)])
if (result !== undefined) {
  play(trainRef.current, RESULT_MOTION[result])
}
```

### `ForgeLog` (useForge) · `toLogLine` (forgeNotebookText)

- 하는 일: 훅은 "무슨 일이 있었는지"만 넘기고, 문장은 화면이 만든다
- 왜: 같은 결과를 노트북 말투로 보여 주려면 문장을 화면 쪽에서 정해야 한다. 위장 말을 바꿀 때 `forgeNotebookText.ts`만 고친다

### `NotebookCell`

- 하는 일: 노트북 셀 하나의 모양. 내용(코드·출력)은 넘겨받기만 한다
- 왜: 셀 7개가 같은 모양이라 한 부품으로 모았다

## 헷갈리기 쉬운 것

- `element.animate(keyframes, options)`: 자바스크립트로 CSS 애니메이션을 한 번 재생한다. 끝나면 원래 모양으로 돌아온다
- `@container`: 화면 전체가 아니라 이 칸(탭·작은 창)의 너비로 규칙을 고른다. 좁으면 위젯 버튼이 한 줄씩 쌓인다

## 확인한 것

- `npm run lint` · `npm run typecheck` · `npm run format:check` · `npm run build` 통과
- 노트북 화면과 용어는 사용자가 개발 서버에서 직접 보고 확인함 (영어가 어렵다는 의견 → 결과 단어를 success · no change · down · crashed로 바꿈)
- Extensions 로고는 같은 SVG를 따로 그려 확인 (스크린샷)

## 한계·다음 이슈

- Chrome 확장 연결이 안 돼서 강화·팔기·각성 버튼 연출을 화면에서 직접 눌러 보지는 못했다
- 밝은 테마는 확인하지 않았다 (코드 색과 Figure 흰 테두리는 어두운 테마 기준)
- 추억의 서고(`GET /api/forge/memories`)는 아직 화면이 없다
