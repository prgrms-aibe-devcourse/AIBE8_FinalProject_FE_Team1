# #69 추가 색 테마가 없다 (Dracula 등 9종)

- 이슈: #69 · 담당: 영서 · 작성일: 2026-12-10

## 한 줄 요약

설정 탭 Color Theme에서 Dark+·Light+·Monokai·Solarized Dark/Light·GitHub Dark/Light·Dracula·One Dark Pro도 고를 수 있다. 화면·에디터·터미널 색이 그 테마 파일의 색으로 바뀐다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | Color Theme 선택지 12개 (기본 3 + 추가 9) |
| 바뀐 것 | `colorThemes.ts` — `EXTRA_COLOR_THEMES`, `loadColorTheme`(테마 파일 → CSS 변수·터미널 색), `THEME_VARIABLE_NAMES` |
| 새 훅·함수 | `useColorTheme` — `<html data-color-theme>`(기본 테마)와 `<html style>` 변수(추가 테마 색)를 바꾸고 터미널 색을 돌려준다 |
| 바뀐 것 | `NewsEditor` — 추가 테마 9개를 Monaco에 등록 / `NewsTerminal`·`Panel` — 테마 이름 대신 `terminalColors`를 받는다 |

## 흐름

```
사용자: Color Theme → Dracula
 → useColorTheme: loadColorTheme('dracula')
    → Shiki의 dracula 테마 파일을 받아 colors를 읽음
    → theme.css 변수 이름을 색 키로 바꿔 찾기 (--vscode-sideBar-background → sideBar.background)
    → 없으면 비슷한 자리 색(FALLBACK_COLOR_KEYS), 그래도 없으면 기본 테마(dark-modern) 색
 → <html data-color-theme="dark-modern" style="--vscode-...: 테마 색">
 → NewsEditor theme="readme-dracula", 터미널 색 변경
```

## 다른 사람이 쓰는 법

- 테마를 더하려면 Shiki에 있는 테마 이름을 `EXTRA_COLOR_THEMES`와 `COLOR_THEME_LABELS`에 추가하면 된다. CSS는 따로 쓰지 않는다.
- theme.css에 변수를 새로 만들면 `THEME_VARIABLE_NAMES`에도 추가해야 추가 테마가 그 색을 덮어쓴다.

## 헷갈리기 쉬운 것

- 추가 테마는 `data-color-theme`에 밝은/어두운 기본 테마를 넣어 두고 그 위에 색을 덮어쓴다. 테마 파일에 없는 색(예: 메뉴 테두리)도 어색하지 않게 하기 위해서다.

## 한계·다음 이슈

- 테마 파일에 색이 없는 자리는 기본 테마 색이라 VSCode와 조금 다를 수 있다.
