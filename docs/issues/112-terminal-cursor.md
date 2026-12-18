# #112 터미널에서 방향키로 커서를 옮길 수 없다

- 이슈: #112 · 담당: 영서 · 작성일: 2026-12-10

## 한 줄 요약

터미널 입력 줄에서 ←→로 커서를 옮기고, 줄 중간에 글자를 넣거나 지울 수 있다. 한글도 두 칸에 맞게 움직인다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | 터미널에서 ←→ 커서 이동, 중간 입력·Backspace, Home/End·⌘←/⌘→·Ctrl+A/E로 줄 처음·끝 |
| 새 훅·함수 | `getTextWidth` — 글자들이 터미널에서 차지하는 칸 수 (한글 2칸) |
| 바뀐 것 | `NewsTerminal` — `createLineEditor`가 `cursorIndex`(커서 앞 글자 수)를 기억 |

## 흐름

```
사용자: ← 누름
 → xterm.js가 '\x1b[D' 전달
 → createLineEditor.handleInput: cursorIndex - 1, 그 글자 폭(1 또는 2)만큼 커서를 왼쪽으로
사용자: 줄 중간에서 글자 입력
 → 커서 자리에 글자를 쓰고, 커서 뒤 글자들을 다시 쓴 다음 커서를 제자리로 돌림
사용자: 줄 중간에서 Backspace
 → 지운 글자 폭만큼 왼쪽으로 가서 뒤 글자들을 당겨 쓰고, 남는 칸은 빈칸으로 덮음
```

## 핵심 컴포넌트·함수

### `redrawAfterCursor(erasedWidth)`

- 하는 일: 커서 뒤 글자를 다시 쓰고 커서를 원래 자리로 돌린다. 입력·지우기·이전 명령 불러오기가 모두 이 함수를 쓴다.
- 왜: 터미널은 글자를 "끼워 넣는" 기능이 없어서, 뒤 글자를 직접 다시 그려야 한다.

```ts
const rest = [...currentLine].slice(cursorIndex).join('')
writeInput(rest + ' '.repeat(erasedWidth))
moveCursorLeft(getTextWidth(rest) + erasedWidth)
```

## 헷갈리기 쉬운 것

- `cursorIndex`는 칸 수가 아니라 글자 수다. 화면에서 움직일 칸 수는 `getTextWidth`로 바꿔 계산한다.
- macOS의 ⌘←/⌘→는 xterm.js가 값을 보내지 않아서 `attachCustomKeyEventHandler`에서 Home/End로 바꿔 준다.

## 한계·다음 이슈

- 입력이 터미널 너비보다 길어 다음 줄로 넘어가면 커서 이동이 줄을 넘지 못한다 (기존 Backspace도 같은 한계).
