# #22 터미널 글꼴과 에디터 코드 스타일을 VSCode 기본값으로 맞추기

- 이슈: #22 · 담당: 영서 · 작성일: 2026-12-04

## 한 줄 요약

터미널은 VSCode 기본 글꼴(Menlo)·굵은 입력·명령 상태 아이콘(○ ● ⊗)으로, 에디터는 기울임 없는 Menlo 16px·괄호 색 구분·들여쓰기 안내선으로 맞췄다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | 터미널 프롬프트 왼쪽 여백의 상태 아이콘, 굵은 입력 글자 / 에디터의 괄호 색·들여쓰기 선 |
| 바뀐 것 | `NewsTerminal` — 프롬프트 색 제거, 입력 굵게, `addDecoration()`으로 상태 아이콘, 입력 대기열(`queuedInputs`) |
| 바뀐 것 | `CommandResult` — 실패 여부 `isError` 추가 (지금은 `vscode/terminalCommand.ts`, #27에서 옮김) |
| 바뀐 것 | `NewsEditor` — Victor Mono 기울임 글꼴 제거, `Menlo` 16px, `bracketPairColorization`, `guides`, jsx·tsx 괄호 규칙 등록 |
| 라이브러리 | `@fontsource/victor-mono` 제거 |

## 흐름

```
사용자: 터미널에 'news ls' 입력 후 Enter
 → 프롬프트가 찍힐 때 그 줄에 ○ (incomplete)
 → runCurrentLine(): runTerminalCommand() 실행
 → finishPrompt(): ○ 지우고 결과에 따라
      isError false → ● (success, 회색)
      isError true  → ⊗ (error, 빨강)   예: '/help', 없는 카테고리
      빈 줄·Ctrl+C  → 표시 없음
 → 결과 출력 → writePrompt(): 새 프롬프트에 다시 ○
```

## 핵심 컴포넌트·함수

### `addDecoration(terminal, marker, state)`

- 하는 일: 프롬프트 줄에 마커(줄 위치 표시)를 달고, 그 줄 왼쪽 여백에 Codicon `terminal-decoration-<상태>` 아이콘을 그린다.
- 왜: VSCode 터미널도 같은 방식(xterm 데코레이션)으로 명령 상태를 그린다. 데코레이션은 아직 실험 기능이라 `allowProposedApi: true`를 켜야 한다.

```ts
const decoration = terminal.registerDecoration({ marker, x: 0 })
decoration?.onRender((element) => {
  element.classList.add('codicon', `codicon-terminal-decoration-${state}`,
    styles.decoration, styles[state])
})
```

### `writePrompt()` 와 `queuedInputs`

- 하는 일: 프롬프트를 다 쓴 뒤(write 콜백)에 마커를 달고, 그 사이에 들어온 입력은 모아 뒀다가 처리한다.
- 왜: `terminal.write`는 비동기라 바로 마커를 달면 프롬프트가 찍히기 전 줄에 붙는다. 그동안 빠르게 친 글자·붙여넣기가 섞이지 않게 대기열에 둔다.

```ts
terminal.write(PROMPT, () => {
  promptMarker = terminal.registerMarker(0)
  pendingDecoration = addDecoration(terminal, promptMarker, 'incomplete')
  isBusy = false
  queuedInputs.splice(0).forEach(handleInput)
})
```

### `EDITOR_OPTIONS` (`NewsEditor`)

- 하는 일: VSCode 기본값과 같은 글꼴·괄호 색·들여쓰기 안내선을 켠다. 괄호 색 3개는 테마(`createTheme`)의 `editorBracketHighlight.foreground1~3`(노랑·분홍·파랑).
- 왜 jsx·tsx 괄호 규칙을 따로 넣나: Monaco에는 jsx·tsx 언어가 없어서 직접 등록하는데, 괄호 규칙이 없으면 괄호 색 구분·자동 닫기가 안 된다.

```ts
bracketPairColorization: { enabled: true },
guides: { indentation: true, highlightActiveIndentation: true },
```

## 헷갈리기 쉬운 것

- **마커(`IMarker`)**: 터미널 줄 위치를 기억하는 표시. 줄이 위로 밀려도 같은 줄을 따라간다.
- **`\x1b[1m` / `\x1b[22m`**: ANSI 코드로 굵게 켜기 / 끄기. 입력한 글자만 굵게 보인다.
- **아이콘 크기 선택자**: `.decoration:global(.codicon[class*='codicon-'])`처럼 써야 Codicon 기본 크기를 이긴다 (#11 참고).

## 한계·다음 이슈

- 명령은 바로 끝나서 ○가 보이는 건 입력을 기다리는 동안뿐이다.
- 에디터 글꼴 크기는 VSCode처럼 바꿀 수 있는 설정이 없다.
