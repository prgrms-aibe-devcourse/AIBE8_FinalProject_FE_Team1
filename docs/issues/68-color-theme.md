# #68 색 테마를 바꿀 수 없다 (기본 3종)

- 이슈: #68 · 담당: 영서 · 작성일: 2026-12-10

## 한 줄 요약

설정 탭 Appearance > Color Theme에서 Dark Modern(기본)·Light Modern·Dark High Contrast를 고르면 화면·에디터·터미널 색이 바로 바뀌고, 새로고침해도 남는다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | 설정 탭 Appearance 목차, Color Theme 선택 (Commonly Used에도 보임) |
| 새 파일 | `colorThemes.ts` — 테마 목록·이름, Monaco 테마 이름, 터미널 색 |
| 바뀐 것 | `styles/theme.css` — `:root[data-color-theme='light-modern']`, `'dark-high-contrast'` 블록 |
| 바뀐 것 | `ContextMenu`·`Dialog`·`CommandPalette` CSS — 직접 적은 색을 `--vscode-menu-*`·`--vscode-button-secondary*` 변수로 |
| 바뀐 것 | `NewsEditor` — Monaco 테마 3개(Dark+/Light+ 코드 색 + 테마별 에디터 색), `colorTheme` prop |
| 바뀐 것 | `NewsTerminal` — `colorTheme`이 바뀌면 `terminal.options.theme` 변경 |

## 흐름

```
사용자: 설정 탭 Color Theme → Light Modern
 → Workbench: setColorTheme (useStoredState로 브라우저에 저장)
 → <html data-color-theme="light-modern"> → theme.css 변수가 바뀌어 화면 색 변경
 → NewsEditor theme="readme-light-modern" / NewsTerminal 색 변경
```

## 다른 사람이 쓰는 법

- 새 화면을 만들 때 색은 직접 적지 말고 `var(--vscode-...)` 변수를 쓴다. 그래야 테마를 바꿀 때 같이 바뀐다.
- 추가 색 테마(#69)는 `COLOR_THEMES`에 이름을 더하고, theme.css 블록·Monaco 테마·`TERMINAL_COLORS`를 하나씩 추가한다.

## 한계·다음 이슈

- High Contrast의 목록 선택 표시는 VSCode처럼 테두리(outline)로 그리지 않고 배경색만 바꾼다.
- 신호등·윈도우 닫기 버튼, 파일 아이콘 색, 터미널 성공/실패 표시 색은 테마와 관계없이 같다 (VSCode도 같음).
