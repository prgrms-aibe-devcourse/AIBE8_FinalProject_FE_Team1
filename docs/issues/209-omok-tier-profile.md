# #209 오목 티어·연승 프로필과 그래프 판 디자인

- 이슈: #209 · 담당: 영서 · 작성일: 2026-12-22

## 한 줄 요약

서버의 점수·티어·연승(BE #303)을 내 전적·매칭 상대·대국자 칸·랭킹에 보여 주고, 오목판을 x·y 그래프처럼 바꿔 돌을 테두리로만 구분한다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| api | `OmokPlayer`에 `score` · `tier` · `winStreak` · `bestWinStreak`, `OmokRanker`에 `score` · `tier` · `winStreak`, 새 타입 `OmokTier` |
| 새 함수 | `domains/game/omokTier.ts` — 칭호 이름, 다음 티어까지 남은 점수·승 수, 연승 단계, 연승 안내 문장 |
| 새 컴포넌트 | `OmokTierBadge`(티어 칭호), `OmokStreakBadge`(불꽃 + 연승 수) |
| 화면 | 내 전적: 닉네임 옆 칭호, 점수와 다음 티어까지 막대, 연승 구역(한 승에 한 칸 + 다음 목표 한 줄) |
| 화면 | 랭킹: 점수 순, 닉네임 · 불꽃(3연승부터) · 칭호 · 점수 · 승률 (전적은 점수에 마우스를 올리면) |
| 화면 | 찾았습니다 카드·대국자 칸: 상대 칭호·점수, 3연승부터 불꽃 |
| 바뀐 것 | `OmokBoard` — 나무 바둑판 → 에디터 배경의 그래프(옅은 격자, 왼쪽·아래 축과 화살표, 0~14 눈금). 돌은 흑 굵은 실선 원, 백 얇은 점선 원. 기보 좌표도 `(x, y)` |
| 바뀐 것 | `omokBattleStore` — 끊기면 다시 연결해 보는 시간 30초 → 3초 (BE #302), 결과 문구도 3초 |

## 흐름

```
오목 화면을 연다 → OmokLobby
 → 내 전적 탭: OmokRecordPanel
      ① TierProgress: toNextTier()·toTierProgress()로 "Mid까지 100점 (5승)"과 막대
      ② StreakSection: toStreakLevel(winStreak)로 none·warm(3)·hot(5)·blaze(10) 색, toStreakMessage()로 다음 목표
 → 랭킹 탭: OmokRankingPanel (서버가 점수 순으로 준다)
 → [대국 상대 찾기] → MATCHED의 players(점수·티어·연승 포함)
      → 찾았습니다 카드, 대국자 칸에 OmokTierBadge · OmokStreakBadge
```

## 핵심 컴포넌트·함수

### `toStreakLevel()` · `toStreakMessage()`

- 하는 일: 연승 수로 단계(none·warm·hot·blaze)와 "2승만 더 하면 5연승입니다." 같은 한 줄을 정한다
- 왜: 연승이 높아질수록 색이 진해지고(10연승부터 천천히 빛남), 다음 목표가 보여야 한 판 더 하고 싶어진다. 게임처럼 보이지 않게 커밋 기록 잔디 모양으로 그린다

```ts
const goal = STREAK_GOALS.find((value) => value > winStreak)
if (goal !== undefined) {
  return `${goal - winStreak}승만 더 하면 ${goal}연승입니다.`
}
```

### `OmokBoard`

- 하는 일: 판을 그래프처럼 그린다. 돌 속은 배경색으로 칠해 격자를 가리고 테두리로만 구분한다
- 왜: 흑·백 돌과 나무판은 한눈에 오목이라 티가 난다. 그래프의 점 표시처럼 보이게 했다. 이긴 줄은 양 끝을 잇는 빨간 선(추세선처럼)

```css
.black { stroke-width: 4; }
.white { stroke-width: 1.8; stroke-dasharray: 3.5 3; }
```

## 다른 사람이 쓰는 법

- 티어 칭호는 `<OmokTierBadge tier={...} />`, 연승은 `<OmokStreakBadge winStreak={...} />`. 연승을 남에게 보일지는 `isStreakShown()`(3연승부터)
- 티어 구간은 서버(BE `OmokTier`)와 `omokTier.ts`의 `TIER_MIN_SCORE`에 같이 있다. 바꿀 때 둘 다 고친다

## 헷갈리기 쉬운 것

- `color-mix(in srgb, 색 75%, var(--vscode-foreground))`: 고정 색에 테마 글자색을 섞어 밝은·어두운 테마 모두에서 읽히게 한다
- `@media (prefers-reduced-motion: reduce)`: 움직임을 줄이라고 설정한 사람에게는 10연승 깜빡임을 끈다

## 확인한 것

- `npm run lint` · `npm run typecheck` · `npm run build` 통과
- BE #303 브랜치를 띄우고 화면에서 확인: 5연승(1100점 Junior, 주황 연승 구역) → 그래프 판에서 대국(테두리 돌, 기보 `(x, y)`, 대국자 칸 칭호·불꽃) → 흑 승리와 이긴 줄 → 11연승(1305점 Mid, 빨간 연승 구역 "지금이 최고 기록입니다.") → 랭킹 점수 순

## 한계·다음 이슈

- 밝은 테마, 작은 창(#148)에서는 화면으로 확인하지 않았다
- 찾았습니다 카드는 잠깐만 보여서 화면으로 확인하지 못했다 (대국자 칸에서 같은 정보를 확인)
- BE #302 · #303이 병합되어야 동작한다. 병합 전 서버는 점수·티어가 없어 칭호가 비어 보인다
