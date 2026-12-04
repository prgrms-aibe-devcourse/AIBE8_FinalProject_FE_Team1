# #12 터미널에서 뉴스 명령어 입력하기

- 이슈: #12 · 담당: 영서 · 작성일: 2026-12-04

## 한 줄 요약

아래 패널의 터미널에 `news ls`, `news cat 5` 같은 명령을 입력하면, 진짜 쉘 대신 정해진 뉴스 명령어만 해석해 결과를 보여준다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | 패널의 Terminal 탭에 VSCode 같은 터미널 |
| 새 컴포넌트 | `NewsTerminal` — xterm.js 터미널을 띄우고 한 줄 입력을 처리 |
| 새 훅·함수 | `createLineEditor()` — 글자 쓰기·지우기(한글 두 칸), ↑↓ 이전 명령, Ctrl+C, Enter 실행 |
| 새 훅·함수 | `newsCommand` — `news ls / cat / grep / bookmark` (`domains/news/newsCommands.ts`) |
| 바뀐 것 | `Panel` — 다른 탭을 봐도 터미널을 숨기기만 해서 내용 유지 |
| 라이브러리 | `@xterm/xterm`, `@xterm/addon-fit` |

- xterm.js: VSCode 터미널이 쓰는 웹 터미널 화면 라이브러리. 화면만 그리고, 명령 실행은 우리가 직접 한다.
- 처음에는 `runNewsCommand` 함수 하나가 모든 명령을 해석했다. 지금은 `runTerminalCommand`가 등록된 명령을 찾아 실행하고, 뉴스 명령은 `newsCommand`로 등록돼 있다 (#27에서 바뀜).

## 흐름

```
사용자: 터미널에 'news grep 반도체' 입력 후 Enter
 → NewsTerminal: terminal.onData → createLineEditor.handleInput()
      글자면 currentLine에 붙이고 화면에 굵게 쓰기
      Enter면 runCurrentLine()
 → runTerminalCommand(입력, { newsCategories })   (vscode/terminalCommandRegistry.ts)
      빈 줄 → 아무것도 안 함, clear → 화면 지우기, help → 모든 명령 사용법
      이름이 'news'인 명령 찾기 → newsCommand.run(['grep', '반도체'], context)
      (없는 명령 → "zsh: command not found: ls", 실행 중 에러 → 실패 안내 한 줄)
 → CommandResult { lines, shouldClear, isError }
 → 화면: lines를 한 줄씩 출력하고 다음 프롬프트
          (일치 없음 → "'반도체'이(가) 들어간 기사가 없습니다.")
```

- 뉴스 데이터는 `Workbench`의 `useNewsCategories()` → `Panel` → `NewsTerminal`의 `newsCategories`로 들어온다 (#25에서 바뀜, 처음에는 `sampleNews`를 직접 읽음).

## 핵심 컴포넌트·함수

### `NewsTerminal`

- 하는 일: 처음 한 번 `Terminal`을 만들어 화면에 붙이고, 패널 크기가 바뀌면 `FitAddon`으로 칸 수를 다시 맞춘다.
- 왜 뉴스를 ref로 읽나: 터미널은 한 번만 만들기 때문에, 명령을 실행하는 순간 최신 뉴스를 `newsCategoriesRef`에서 꺼낸다.

```ts
const lineEditor = createLineEditor(terminal, () => ({
  newsCategories: newsCategoriesRef.current,
}))
const dataListener = terminal.onData(lineEditor.handleInput)
```

### `createLineEditor()` 의 지우기

- 하는 일: xterm.js는 키 입력을 문자열로만 넘겨준다. 줄 편집(지우기, 이전 명령)은 직접 해야 한다.
- 왜 두 칸을 지우나: 한글 같은 넓은 글자는 터미널에서 두 칸을 차지한다.

```ts
const eraseCharacter = (character: string) => {
  const width = WIDE_CHARACTER.test(character) ? 2 : 1
  terminal.write('\b \b'.repeat(width))
}
```

### `Panel`의 `hidden`

- 하는 일: Terminal 탭이 아닐 때 터미널을 지우지 않고 숨긴다.
- 왜: 조건부 렌더링으로 지우면 터미널이 새로 만들어져 쓴 내용이 사라진다.

```tsx
<div className={styles.terminal} hidden={activeTab !== 'terminal'}>
  <NewsTerminal newsCategories={newsCategories} />
</div>
```

## 다른 사람이 쓰는 법

- 내 도메인 명령어(예: `chat`)를 추가하려면 `TerminalCommand` 모양(`name`, `usage`, `run`)으로 자기 도메인 폴더에 만들고, `vscode/terminalCommandRegistry.ts`의 `TERMINAL_COMMANDS`에 한 줄 추가한다. `newsCommand`가 예시다.
- 결과는 `success(lines)` / `failure(message)`로 만든다. 자세한 건 [27번 문서](27-terminal-command-registry.md).
- `NewsTerminal` 안은 고치지 않아도 된다. xterm.js는 이 컴포넌트에서만 쓴다.

## 헷갈리기 쉬운 것

- **`\x1b[33m` 같은 문자열**: ANSI 색 코드. 터미널에 글자색·굵기를 바꾸라고 알려 주는 약속된 문자.
- **`'\r'`, `'\u007f'`**: xterm.js가 Enter, Backspace를 넘길 때 보내는 값.
- **기사 번호**: 모든 카테고리 기사를 이어서 1번부터 매긴다. 카테고리마다 1번이 아니다.

## 한계·다음 이슈

- `news bookmark`는 번호만 확인하고 "로그인한 뒤 쓸 수 있습니다"로 끝난다.
- 새 터미널·분할·종료 버튼은 모양만 있다.
- 글꼴·명령 성공/실패 표시는 #22에서 VSCode 기본값으로 맞춤.
