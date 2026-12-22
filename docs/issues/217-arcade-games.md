# #217 HTTP 상태 코드·포트 번호 퀴즈와 지뢰찾기

- 이슈: #217 · 담당: 영서 · 작성일: 2026-12-23

## 한 줄 요약

Extensions 목록의 "가져올 게임 1~3" 칸에 혼자 하는 게임 3개(HTTP 상태 코드, 포트 번호, 지뢰찾기)를 넣고, 판이 끝나면 내 최고 기록을 서버(BE #307)에 남긴다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | Extensions 목록에 HTTP 상태 코드(globe) · 포트 번호(plug) · 지뢰찾기(bug). 누르면 웹 페이지 탭으로 열린다 |
| 새 컴포넌트 | `QuizScreen` — 두 퀴즈가 같이 쓰는 화면. 시작 → 10문제 → 결과(점수·시간·문제 다시 보기) |
| 새 컴포넌트 | `MinesweeperScreen` — 난이도 3개, 남은 버그 수, 시간, 새 판 버튼, 판 |
| 새 컴포넌트 | `ArcadeRecordCard` — 오른쪽 "내 기록" 카드 (최고 기록, 걸린 시간, 끝낸 판) |
| 새 훅·함수 | `useQuiz`, `useMinesweeper`, `useArcadeRecords`, `useStopwatch` (`domains/game/arcade/`) |
| 새 훅·함수 | `quiz.ts`(문제 섞기·보기 고르기), `minesweeper.ts`(판 만들기·칸 열기), `quizGames.ts`(두 퀴즈 설정), 문제 데이터 2개 |
| api | `GET /api/games/arcade/records/me`, `POST /api/games/arcade/records` (`api/arcade.ts`) |
| 바뀐 것 | `games.ts` — imported-1~3 → `http-status` · `port` · `minesweeper` / `GameScreen` — 게임마다 화면 연결, 준비 중 화면과 그 CSS 삭제 |

## 흐름

```
사용자: Extensions에서 게임 클릭
 → GameScreen: 이름표마다 QuizScreen(HTTP_STATUS_QUIZ | PORT_QUIZ) 또는 MinesweeperScreen
 → useArcadeRecords: GET /records/me → 이 게임 기록을 카드에    (401이면 "로그인하면 최고 기록이 남습니다")

퀴즈: 시작(Enter) → createQuiz로 10문제 → 보기 클릭(또는 1~4) → 0.7초 정답 표시 → 다음 문제
      → 마지막 문제를 고른 순간 시간 정지 → POST /records { game, score: 맞힌 수, elapsedMs }
지뢰찾기: 첫 칸 클릭 → placeMines(첫 칸과 둘레 제외) → 시간 시작 → 열기·깃발·둘레 열기
      → 지뢰가 없는 칸을 다 열면 깸 / 지뢰를 열면 짐 → POST /records { score: 연 칸 수 }
 → 카드: 받은 기록으로 바뀌고 "최고 기록을 바꿨습니다!" 또는 "기록에 남겼습니다."
         (비로그인이면 "로그인하면 기록이 남습니다.", 그 밖의 실패는 서버 문장)
```

## 핵심 컴포넌트·함수

### `createQuiz()` (`quiz.ts`)

- 하는 일: 재료에서 겹치지 않게 10문제를 뽑고, 문제마다 방향(코드→이름 / 이름→코드)을 무작위로 정하고, 오답 보기 3개를 같은 재료의 다른 줄에서 고른다.
- 왜: 문제 데이터만 바꾸면 퀴즈가 하나 더 생기게 하려고, 화면과 상관없는 함수로 뺐다. 포트 번호 퀴즈가 이 덕분에 설정(`PORT_QUIZ`) 하나로 끝났다.

```ts
const wrongChoices = shuffle(items.filter((other) => other !== item))
  .slice(0, CHOICE_COUNT - 1)
  .map((other) => toChoiceText(other, direction))
const choices = shuffle([toChoiceText(item, direction), ...wrongChoices])
```

### `placeMines()` · `openCell()` (`minesweeper.ts`)

- 하는 일: 첫 칸과 그 둘레 8칸을 빼고 지뢰를 묻는다. 칸을 열 때 둘레 지뢰가 0인 칸이면 둘레도 이어서 연다(스택으로 퍼져 나감).
- 왜: 첫 칸이 늘 0이라 시작부터 넓게 열려서 운으로 지는 판이 없다. 판은 바꾸지 않고 늘 새 판을 돌려줘서 React가 바뀐 것을 알아채고 다시 그린다.

```ts
cell.isOpen = true
if (!cell.isMine && cell.adjacentMines === 0) {
  stack.push(...toNeighbors(opened, position))
}
```

### `useArcadeRecords(game)`

- 하는 일: 화면이 열리면 내 기록을 받고, `saveRecord(score, elapsedMs)`로 판을 남긴 뒤 받은 기록으로 카드를 바꾼다.
- 왜: 퀴즈와 지뢰찾기가 같은 기록 카드를 써서 받기·남기기·비로그인 처리를 한 훅에 모았다. 지뢰찾기는 난이도를 바꾸면 `game`이 바뀌어 그 난이도 기록을 새로 받는다.

## 다른 사람이 쓰는 법

- 퀴즈를 하나 더 만들려면 문제 데이터(`QuizItem[]`)와 `QuizGame` 설정을 만들고, `GameScreen`에서 `<QuizScreen key={page} quizGame={...} />`로 넣는다. 서버 `ArcadeGame`에도 게임을 추가해야 기록이 남는다.
- 문제 수(`QUESTION_COUNT` = 10)나 지뢰찾기 판 크기를 바꾸면 서버 `ArcadeGame.maxScore`도 같이 바꿔야 한다. 다르면 서버가 400으로 거절한다.

## 헷갈리기 쉬운 것

- `key={page}`: 두 퀴즈가 같은 `QuizScreen` 컴포넌트라서 key가 없으면 탭을 바꿔도 진행 상태가 이어진다. key가 바뀌면 React가 컴포넌트를 처음부터 새로 만든다.
- `onContextMenu` + `preventDefault()`: 오른쪽 클릭 때 브라우저 메뉴 대신 깃발을 꽂는다.

## 한계·다음 이슈

- 게임 화면을 연 채 로그인·로그아웃하면 기록 카드는 다음 판이 끝날 때 새로 받는다. 바로 새로 받으려면 대장간 `forgeSession` 같은 장치가 필요한데, 같은 코드가 세 번째가 돼서 넣지 않았다. 회원이 바뀐 것을 알리는 공용 장치로 합칠지 따로 정한다.
- 모바일(터치)에서는 오른쪽 클릭이 없어 깃발을 꽂을 수 없다.
