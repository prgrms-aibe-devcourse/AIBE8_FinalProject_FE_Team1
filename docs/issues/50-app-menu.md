# #50 ☰ 메뉴(File~Help)가 열리지 않는다

- 이슈: #50 · 담당: 영서 · 작성일: 2026-12-07

## 한 줄 요약

타이틀바 메뉴가 열린다. Mac은 ☰ → 메뉴 이름에 마우스를 올리면 옆으로 하위 메뉴, Windows는 메뉴바의 이름을 누르면 그 아래로 메뉴가 열린다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | Mac ☰ / Windows File~Help 메뉴. 항목 오른쪽에 OS에 맞는 단축키 표시 |
| 동작하는 항목 | Terminal → New Terminal(터미널 열기), Help → Welcome(Welcome 탭 열기) |
| 새 파일 | `appMenus.ts` — 메뉴 이름과 항목 목록 (`createAppMenus`) |
| 바뀐 것 | `ContextMenu` — 탐색기 우클릭 메뉴를 같이 쓰도록 단축키(`shortcut`)·하위 메뉴(`submenu`)를 추가, `onSelect` 없는 모양만 있는 항목 허용 |
| 바뀐 것 | `TitleBar` — 열린 메뉴를 기억하고(`openMenu`) 버튼 아래에 `ContextMenu`를 띄움 |
| 바뀐 것 | `IconButton` — `onClick`이 클릭 이벤트를 받는다 (버튼 위치를 알아야 메뉴를 그 아래에 띄울 수 있다) |

## 흐름

```
Mac: ☰ 클릭 → TitleBar.toggleMenu('☰') → ContextMenu에 메뉴 이름 8개(각각 submenu)
     → 이름에 마우스 → CSS :hover로 하위 메뉴 표시 → 항목 클릭 → onSelect 실행 → 메뉴 닫힘
Windows: 메뉴 이름 클릭 → 그 메뉴 항목만 표시
         → 열린 채로 다른 이름에 마우스 → switchMenu로 그 메뉴로 바뀜
         → 같은 이름 다시 클릭 → 닫힘
닫기: 메뉴 밖 클릭, Esc, 창 떠나기 (ContextMenu의 useEffect)
```

## 핵심 컴포넌트·함수

### `toggleMenu`의 `event.stopPropagation()`

- 왜: `ContextMenu`는 window에 클릭이 오면 "메뉴 밖을 눌렀다"고 보고 닫는다. 메뉴 버튼 클릭이 window까지 올라가면 열자마자 닫히므로 중간에서 멈춘다. 하위 메뉴가 있는 줄을 누를 때도 같은 이유로 멈춘다.

### `createAppMenus(actions, shortcut)`

- 하는 일: 메뉴 목록을 만든다. 동작하는 항목은 `actions`의 함수를 `onSelect`로 받는다.
- 다음 이슈에서 Run 창(#51), 이용약관·개인정보처리방침(#52)은 여기 `onSelect`를 붙이면 된다.

## 다른 사람이 쓰는 법

- 메뉴에 동작을 붙이려면 `AppMenuActions`에 함수를 추가 → `Workbench`에서 `TitleBar`로 넘기기 → `appMenus.ts` 항목에 `onSelect`.

## 한계·다음 이슈

- Keyboard Shortcuts Reference, 문의하기, About, File·Edit·Selection·View·Go 항목은 눌러도 메뉴만 닫힌다 (와이어프레임에서 꾸밈용, 동작이 정해지지 않음).
- 터미널 패널에서 다른 탭(Problems 등)을 보고 있으면 New Terminal을 눌러도 Terminal 탭으로 바뀌지 않는다.
- 키보드 화살표로 메뉴를 이동하는 기능은 없다.
- Windows 화면은 `detectPlatform`을 잠깐 `'windows'`로 바꿔 확인했다.
