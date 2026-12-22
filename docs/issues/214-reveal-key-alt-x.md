# #214 뉴스 보기 키를 Alt+X로 바꾸기 (윈도우 NVIDIA 오버레이와 Alt+Z 충돌)

- 이슈: #214 · 담당: Luvys99 · 작성일: 2026-12-22

## 한 줄 요약

뉴스 파일에서 뉴스를 보는 키가 Alt+Z(맥은 ⌥Z)에서 Alt+X(맥은 ⌥X)로 바뀌었다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | 상태바 `Alt+X: Hold`/`Toggle`, 설정 화면, 시작 안내, 소개 창 문구가 Alt+X로 바뀌었다 |
| 바뀐 것 | `useRevealKey` — `event.code`를 `'KeyZ'` 대신 `'KeyX'`로 비교한다 |
| 문서 | `README.md`, `docs/FRONTEND.md`, blog·techfeed README의 Alt+Z를 Alt+X로 바꿨다. 지난 이슈 문서(`docs/issues/`)는 그때 기록이라 그대로 둔다 |

## 흐름

```
사용자: 뉴스 파일을 열고 Alt+X(맥은 ⌥X)를 누름
 → useRevealKey (훅): window keydown(capture)에서 KeyX + Alt만 눌렸는지 본다
     ① 터미널·검색창 같은 입력칸이면 가로채지 않는다
     ② 맞으면 preventDefault로 x(맥은 ≈)가 에디터에 입력되지 않게 막는다
 → hold: 누르고 있는 동안 true / toggle: 누를 때마다 켜고 끔
 → EditorArea: 위장 코드 대신 기사 배열을 보여 준다 (X나 Alt를 떼면 위장 코드로)
```

## 핵심 컴포넌트·함수

### `useRevealKey()`의 `isRevealKey()`

- 하는 일: 눌린 키가 Alt(맥은 Option)+X인지 알려 준다.
- 왜 X: 윈도우에 NVIDIA 그래픽 드라이버 앱(GeForce Experience·NVIDIA App)이 깔려 있으면 Alt+Z를 오버레이(게임 위에 뜨는 NVIDIA 메뉴) 단축키로 먼저 가져간다. 그래서 브라우저에 keydown이 오지 않는다. X는 Z 바로 옆이라 왼손으로 누르기 편하고, 브라우저·윈도우·NVIDIA·VSCode 기본 단축키와 겹치지 않는다.
- 왜 `event.code`: 맥의 Option+X는 `event.key`가 `'≈'`이고, 한글 입력 상태에서는 `'ㅌ'`이다. 글자가 아니라 키 위치로 비교해야 모두 같은 키로 알아본다.

```ts
event.code === 'KeyX' &&
  event.altKey &&
  !event.metaKey &&
  !event.ctrlKey &&
  !event.shiftKey
```

## 한계·다음 이슈

- 윈도우에서 Alt+X로 뉴스가 보이는지는 아직 직접 눌러 확인하지 못했다.
- 사용자가 따로 깐 프로그램(녹화·메신저 등)이 Alt+X를 쓰면 다시 막힐 수 있다. 그런 문의가 오면 설정에서 키를 고를 수 있게 하는 것을 검토한다.
- 한국어 윈도우 키보드는 오른쪽 Alt가 한/영 키로 동작하는 경우가 많아, 왼쪽 Alt를 눌러야 한다.
