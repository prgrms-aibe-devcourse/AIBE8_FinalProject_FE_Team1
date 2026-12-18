# #143 Extensions에서 미니게임을 열 수 없다

- 이슈: #143 · 담당: 영서 · 작성일: 2026-12-14

## 한 줄 요약

Extensions 패널에 게임 5칸이 보이고, 누르면 웹 페이지 탭으로 열리며, 창 모드 버튼으로 오른쪽 아래 작은 창에 띄울 수 있다. 게임 화면은 아직 임시 화면이다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | Extensions 패널: 검색창(모양만) · INSTALLED 5 · 게임 5칸 (설치 버튼 없음, 비로그인도 가능) |
| 화면 | 웹 페이지 탭: 주소 줄(`localhost:5173/omok`) + 창 모드 버튼 / 게임 임시 화면 |
| 화면 | 작은 창: 화면 오른쪽 아래, 탭 줄에 안 보임. 원래 탭에는 "창 모드로 전환되었습니다" |
| 새 파일 | `domains/game/games.ts` — 게임 이름표 `GAME_PAGES`, 게임 정보 `GAMES`, `isGamePage` |
| 새 컴포넌트 | `ExtensionsView`(게임 목록), `WebPageView`(웹 페이지 탭), `GameWindow`(작은 창), `GameScreen`(게임 화면, 탭·창이 같이 씀) |
| 새 함수 | `useEditorTabs.ts` — `toWebTabId`, `toWebTab`, 타입 `WebPage`·`WebTab` |
| 바뀐 것 | `isFileTab` — 웹 페이지 탭은 파일 탭이 아니다 (상태바 Ln·Col도 안 보임) |
| 바뀐 것 | `SideBar` — `extensions` 칸 / `EditorTabs` — 웹 페이지 탭은 게임 아이콘·이름 / `Workbench` — 작은 창 정보 `gameWindow` |

## 흐름

```
사용자: Extensions 패널에서 「오목」 클릭
 → ExtensionsView: onOpenGame('omok')
 → Workbench: editorTabs.openTab(toWebTabId('omok'))   탭 id = 'web://omok'
 → EditorArea: toWebTab('web://omok') = { kind: 'web', page: 'omok' }
 → WebPageView: 주소 줄 + GameScreen(오목 임시 화면)

사용자: 창 모드 버튼
 → Workbench: setGameWindow({ content: 'omok' })
 → GameWindow: 오른쪽 아래에 오목 화면
 → WebPageView: windowContent === 'omok' 이라 게임 대신 "창 모드로 전환되었습니다"

사용자: 작은 창 ×
 → Workbench: setGameWindow(undefined)   창 정보를 비움
 → 오목 탭에 다시 게임 화면
```

## 핵심 컴포넌트·함수

### `toWebTab(tabId)` (useEditorTabs.ts)

- 하는 일: 글자 탭 id를 풀어 `{ kind: 'web', page }`로 돌려준다. 웹 페이지 탭이 아니면 `undefined`.
- 왜: 열린 탭 목록은 지금처럼 글자로 둔다. 약관 탭(`policy://`)과 같은 방식이라 탭 닫기·이름 바꾸기·폴더 테마 바꾸기 코드를 건드리지 않는다. 탭 목록을 객체로 바꾸는 방법은 고칠 곳이 많아 고르지 않았다 (12/14 사용자 결정).

```ts
const page = tabId.slice(WEB_TAB_PREFIX.length)
return isGamePage(page) ? { kind: 'web', page } : undefined
```

### `gameWindow` (Workbench)

- 하는 일: 작은 창 정보. 열린 탭 목록 밖에 따로 둔다.
- 왜: 작은 창은 탭 줄에 보이지 않아야 하고, 다른 탭으로 가도 떠 있어야 한다. `mode` 칸은 없다. 값이 있는 것 자체가 창 모드다 (Extensions 설계 러버덕).

```tsx
const [gameWindow, setGameWindow] = useState<GameWindowState>()
// GameWindowState = { content: WebPage }
```

## 다른 사람이 쓰는 법

- 게임 화면은 `GameScreen`에서 `page`에 맞는 화면을 그리게 바꾸면 웹 페이지 탭과 작은 창에 같이 보인다.
- 커뮤니티·채용공고를 웹 페이지 탭으로 열려면 `WebPage` 타입에 이름표를 더하고 `toWebTab`이 그 이름표도 알아보게 한다.

## 한계·다음 이슈

- 게임 화면은 임시 화면이다. 오목 옮기기는 다음 이슈.
- 가져올 게임 3칸은 이름·설명이 임시다. 어떤 게임을 가져올지 정하면 `GAMES`를 고친다.
- 작은 창은 위치가 고정이다(끌어서 옮기기 없음). 오른쪽 AI agent 창이 열려 있으면 그 아래쪽 입력창을 가린다.
- 작은 창이 떠 있는 동안 원래 탭을 닫아도 작은 창은 남는다.
