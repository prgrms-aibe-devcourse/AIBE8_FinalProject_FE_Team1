# #27 터미널 명령어를 도메인별로 등록하는 구조로 바꾸기

- 이슈: #27 · 담당: 영서 · 작성일: 2026-12-04

## 한 줄 요약

터미널 명령을 한 파일의 if문에서 꺼내, 각 도메인이 자기 파일에 명령을 만들고 등록 목록에 한 줄만 추가하면 동작하게 바꿨다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 새 파일 | `vscode/terminalCommand.ts` — 명령어 하나의 모양 `TerminalCommand`, 재료 `CommandContext`, 결과 함수 `success`·`failure` |
| 새 파일 | `vscode/terminalCommandRegistry.ts` — 등록 목록 `TERMINAL_COMMANDS`, 실행기 `runTerminalCommand()`, `help`·`clear` |
| 바뀐 것 | `domains/news/newsCommands.ts` — `runNewsCommand()` → `newsCommand` 객체 (다른 도메인의 견본) |
| 바뀐 것 | `NewsTerminal` — 명령 결과를 기다렸다가(async) 출력, 실행 중 들어온 입력은 모아 뒀다가 처리 |
| 문서 | docs/FRONTEND.md 「터미널 명령어 추가하는 법」, CONVENTION.md에 도메인이 `vscode/terminalCommand.ts`만 가져다 쓴다는 규칙 |

- 동작은 그대로다: `news ls`, `news cat`, `news grep`, `news bookmark`, `help`, `clear`

## 흐름

```
사용자: 터미널에 'news ls 사회' 입력 후 Enter
 → NewsTerminal (컴포넌트) · createLineEditor
      isBusy = true, 이후 들어오는 입력은 queuedInputs에 모아 둠
 → runTerminalCommand(입력, { newsCategories })   (terminalCommandRegistry.ts)
      ① 첫 단어로 나누기: name='news', args=['ls','사회']
      ② 'clear' / 'help'면 직접 처리 (help = 등록된 usage 모음)
      ③ TERMINAL_COMMANDS에서 name이 같은 명령 찾기   (없으면 zsh: command not found)
      ④ await command.run(args, context)              (에러가 나면 "명령을 실행하지 못했습니다")
 → 화면: 결과 줄 출력, 프롬프트 앞에 성공 ● / 실패 빨간 ⊗
 → 새 프롬프트가 찍히면 모아 둔 입력을 순서대로 처리
```

## 핵심 컴포넌트·함수

### `TerminalCommand` (`vscode/terminalCommand.ts`)

- 하는 일: 명령어 하나의 모양. 이름(`name`), help에 나올 사용법(`usage`), 실행 함수(`run`).
- 왜 `run`이 Promise: 북마크처럼 서버에 요청하는 명령도 같은 모양으로 만들 수 있게.

```ts
export type TerminalCommand = {
  name: string
  usage: string[]
  run: (args: string[], context: CommandContext) => Promise<CommandResult>
}
```

- `CommandContext`: 터미널이 명령에 넘겨주는 재료. 지금은 `newsCategories`뿐이다.

### `runTerminalCommand()` (`vscode/terminalCommandRegistry.ts`)

- 하는 일: 입력의 첫 단어로 등록된 명령을 찾아 실행한다. `help`는 등록된 `usage`를 모아 자동으로 만든다.
- 왜 목록 방식: 명령이 모두 한 파일 if문에 있으면 북마크·채팅·월급 명령이 늘 때 여러 명이 같은 파일을 고쳐 충돌이 난다.
- 왜 `try/catch`: 서버 요청이 실패해도 터미널이 멈추지 않게 실패 결과로 보여준다.

```ts
const command = TERMINAL_COMMANDS.find((command) => command.name === name)
if (command === undefined) {
  return failure(`zsh: command not found: ${name}`)
}
```

- 왜 파일을 둘로 나눴나: 타입과 등록 목록이 한 파일이면, 등록 목록은 `newsCommands.ts`를 import하고 `newsCommands.ts`는 타입을 import해서 서로 부르게 된다. 불러오는 순서에 따라 깨질 수 있다.

### `createLineEditor()`의 입력 대기열 (`vscode/NewsTerminal.tsx`)

- 하는 일: 명령이 실행되는 동안(`isBusy`) 들어온 키 입력을 `queuedInputs`에 모아 두고, 다음 프롬프트가 찍힌 뒤 순서대로 처리한다.
- 왜: 명령이 async가 되면서 결과가 늦게 올 수 있다. 그 사이 빠르게 친 글자가 결과보다 먼저 찍히거나 순서가 섞이지 않게.

```ts
const handleInput = (data: string) => {
  if (isBusy) {
    queuedInputs.push(data)
    return
  }
```

## 다른 사람이 쓰는 법

터미널 엔진(`vscode/`)은 고치지 않는다. 견본은 `domains/news/newsCommands.ts`의 `newsCommand`.

1. `domains/<도메인>/<도메인>Commands.ts`에 명령을 만든다.

```ts
// domains/salary/salaryCommands.ts (예시)
import { failure, success, type TerminalCommand } from '../../vscode/terminalCommand'

export const salaryCommand: TerminalCommand = {
  name: 'salary',                               // 첫 단어
  usage: ['salary today         오늘 찬 월급'],  // help에 자동으로 나온다
  run: async ([subcommand = '']) => {           // 'salary today' → ['today']
    if (subcommand !== 'today') return failure('usage: salary today')
    const salary = await getTodaySalary()       // api/salary.ts
    return success([`오늘 찬 월급: ${salary.amount}원`])
  },
}
```

2. `vscode/terminalCommandRegistry.ts`의 목록에 한 줄 추가한다.

```ts
const TERMINAL_COMMANDS: TerminalCommand[] = [newsCommand, salaryCommand]
```

- 결과는 `success(줄 목록)` 또는 `failure(메시지)`로 돌려준다. `failure`면 빨간 ⊗가 붙는다.
- 서버 요청은 명령 안에서 `api/<도메인>.ts` 함수로 한다. 에러를 던져도 실행기가 잡아 준다.
- 뉴스 말고 다른 값(예: 로그인 정보)이 필요하면 `CommandContext`에 추가해 달라고 팀장에게 말한다.
- 도메인끼리는 import하지 않지만, `vscode/terminalCommand.ts`(명령어 모양)는 가져다 쓴다. 이건 규칙의 예외다.

## 헷갈리기 쉬운 것

- **`run: async ([subcommand = '', ...rest], { newsCategories })`**: 인자 배열의 첫 값을 `subcommand`(없으면 `''`)로, 나머지를 `rest`로 꺼내고, 두 번째 인자 객체에서 `newsCategories`만 꺼내는 문법(구조 분해).
- **`usage` 줄 맞춤**: help는 모든 명령의 `usage`를 그대로 이어 붙인다. 설명이 같은 칸에서 시작하도록 공백을 직접 맞춘다.
- **`help`·`clear`는 목록에 없다**: 실행기 안에서 직접 처리한다. 같은 이름으로 명령을 등록하면 실행되지 않는다.

## 한계·다음 이슈

- `news bookmark`는 아직 "로그인한 뒤 쓸 수 있습니다"만 보여준다. 로그인이 생기면 `CommandContext`에 로그인 정보를 넣고 북마크 api를 붙인다.
- 명령 이름이 겹쳐도 막지 않는다. 먼저 등록된 명령이 실행된다.
