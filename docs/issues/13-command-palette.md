# #13 Command Palette로 기사 키워드 검색하기

- 이슈: #13 · 담당: 영서 · 작성일: 2026-12-04

## 한 줄 요약

가운데 검색창을 누르거나 ⌘P를 누르면 Command Palette가 열리고, 키워드를 입력해 고르면 그 기사가 있는 파일을 열어 해당 줄로 이동·강조한다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | 화면 위 가운데 떠 있는 검색 창, 고른 줄 전체 파란 강조, 에디터 찾기 창(⌘F) |
| 새 컴포넌트 | `CommandPalette` — cmdk로 만든 검색 창 |
| 새 훅·함수 | `searchNewsLines()` — 뉴스 파일 내용에서 키워드가 든 줄 찾기 (`domains/news/searchNews.ts`) |
| 바뀐 것 | `TitleBar` — 가운데 검색창(Command Center) 클릭 시 열기 |
| 바뀐 것 | `useWorkbenchLayout` — ⌘P 단축키, `openCommandPalette`·`closeCommandPalette` |
| 바뀐 것 | `Workbench.revealSearchMatch()` — 파일을 열고 `searchReveal`을 넘김 |
| 바뀐 것 | `NewsEditor` — `searchReveal`을 받으면 그 줄로 이동·강조·찾기 창 열기 |
| 라이브러리 | `cmdk` |

- cmdk: 검색창 + 키보드로 고르는 목록을 만들어 주는 React 라이브러리. ↑↓·Enter 처리를 대신 해 준다.

## 흐름

```
사용자: 가운데 검색창 클릭 또는 ⌘P
 → useWorkbenchLayout.openCommandPalette() → CommandPalette 표시
 → 키워드 비어 있음 → 뉴스 파일 목록 (고르면 그 파일만 열기)
   키워드 입력     → searchNewsLines(newsCategories, keyword)   (최대 50줄, 없으면 "No matching results")
 → 사용자가 줄 하나 선택 → Workbench.revealSearchMatch(match, keyword)
      ① editorTabs.openTab(match.path)
      ② setSearchReveal({ requestId: Date.now(), path, lineNumber, column, keyword })
      ③ Palette 닫기
 → NewsEditor: searchReveal.path가 지금 파일이면
      줄 전체 강조 → 가운데로 스크롤 → 키워드 선택 → 찾기 창 열기
 → 화면: 찾기 창에 키워드가 들어가 다음·이전 일치로 이동 가능
```

- 바깥을 클릭하거나 Esc를 누르면 닫힌다.

## 핵심 컴포넌트·함수

### `searchNewsLines(categories, keyword)`

- 하는 일: 카테고리마다 에디터에 보일 파일 내용(`toNewsFileContent`)을 만들어 줄 단위로 나누고, 키워드가 든 줄의 경로·줄 번호·열을 돌려준다. 대소문자는 무시한다.
- 왜: 에디터에 보이는 내용과 똑같은 텍스트에서 찾아야 줄 번호가 맞는다.

```ts
toNewsFileContent(category).split('\n').map((lineText, index) => ({
  lineNumber: index + 1,
  column: lineText.toLowerCase().indexOf(lowerKeyword) + 1, // 없으면 0
}))
// ...
.filter((match) => match.column > 0)
```

### `CommandPalette`

- 하는 일: 키워드 상태를 들고 `searchNewsLines` 결과를 `Command.Item`으로 보여준다.
- `shouldFilter={false}`: cmdk의 자체 필터를 끄고 우리가 찾은 결과를 그대로 보여준다. 항목의 `value`는 `경로:줄번호`라 cmdk 필터에 맡기면 키워드와 맞지 않는다.

### `NewsEditor`의 검색 이동 `useEffect`

- 하는 일: 줄 전체 강조(데코레이션), 가운데 스크롤, 키워드 선택 뒤 Monaco의 `actions.findWithSelection`을 실행해 찾기 창에 키워드를 넣는다.
- 왜 `requestId`가 있나: 같은 줄을 다시 골라도 값이 바뀌어 다시 이동하게 하고, `handledRequestIdRef`로 다른 탭을 보고 돌아왔을 때는 다시 이동하지 않게 한다.

```ts
editor.revealLineInCenter(lineNumber)
editor.setSelection(keywordRange)
editor.focus()
editor.trigger('command-palette', 'actions.findWithSelection', null)
```

## 헷갈리기 쉬운 것

- **데코레이션**: Monaco에서 글자는 그대로 두고 줄 배경 같은 표시만 덧씌우는 것. `createDecorationsCollection`으로 만들고 `clear()`로 지운다.
- **`onMouseDown` + `stopPropagation`**: 바깥(overlay)을 누르면 닫고, 창 안을 누르면 닫히지 않게 막는다.

## 한계·다음 이슈

- 찾기 창의 다음 버튼은 열린 파일 안에서만 이동한다. 다른 파일의 결과는 Palette 목록에서 고른다.
- 뉴스 파일만 검색한다. 탐색기에서 만든 파일은 찾지 않는다.
- Palette에는 VSCode처럼 명령(`>`) 실행 기능이 없다.
