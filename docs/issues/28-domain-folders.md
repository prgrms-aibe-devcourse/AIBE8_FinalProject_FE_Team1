# #28 프론트 폴더를 vscode와 domains로 나누기

- 이슈: #28 · 담당: 영서 · 작성일: 2026-12-04

## 한 줄 요약

`src/`를 공용 화면 틀(`vscode/`)과 기능별 폴더(`domains/<도메인>/`)로 나눠, 누가 어느 파일을 맡는지 폴더만 보고 알 수 있게 했다. 동작은 그대로다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 옮긴 것 | `components/workbench/`, `components/icons/` → `vscode/` (VSCode 모양 화면 틀) |
| 옮긴 것 | `news/` → `domains/news/`, `useNewsCategories`도 `domains/news/`로 |
| 새 폴더 | `domains/member/`, `news/`, `chat/`, `community/`, `salary/`, `admin/` — 폴더마다 `README.md` |
| 문서 | CONVENTION.md Frontend 규칙에 「폴더 구조」, docs/FRONTEND.md 새로 작성 |

- 파일은 `git mv`로 옮겼고, 코드는 import 경로만 바뀌었다.
- `git mv`: 파일을 옮기면서 git에 "이동"으로 알려 주는 명령. 옮긴 뒤에도 `git log --follow`로 예전 기록을 볼 수 있다.

## 흐름

코드가 아니라 폴더 규칙이라, 새 기능을 만들 때 파일이 놓이는 순서로 적는다.

```
api/client.ts                  axios 인스턴스 (팀장)
 → api/<도메인>.ts              서버 요청 함수·응답 타입 (도메인 담당자)
 → domains/<도메인>/use*.ts     데이터를 받아 오는 훅 (도메인 담당자)
 → domains/<도메인>/*.tsx·*.ts  화면 코드, 데이터 변환 함수 (도메인 담당자)
 → vscode/Workbench.tsx 등      도메인 화면을 VSCode 화면 자리에 놓기 (팀장 리뷰)
```

## 핵심 규칙

### 폴더 3개

```txt
src/
  api/          서버 요청 (우편실)
  vscode/       VSCode 모양 화면 틀 (건물 뼈대·복도) ← 팀장
  domains/      기능별 코드 (팀별 사무실) ← 각 담당자
```

- 왜: 전부 `components/vscode/` 한 폴더에 있으면 채팅·북마크·회원 코드가 같은 곳에 쌓여 담당을 알기 어렵다.

### import 방향

- `vscode/` → `domains/` 가져다 쓰기: 된다 (예: `Workbench.tsx`가 `useNewsCategories`를 import).
- `domains/A` → `domains/B`: 안 된다.
- 왜: 채팅 코드가 뉴스 코드를 가져다 쓰면, 뉴스를 고쳤을 때 채팅이 깨진다. 다른 도메인 데이터가 필요하면 `api/`로 받는다.
- 예외: 도메인은 `vscode/terminalCommand.ts`(터미널 명령어 모양)만 가져다 쓴다 (#27에서 추가).

### 도메인 폴더 `README.md`

- 하는 일: 그 도메인이 맡는 기능과 VSCode 화면에서 보이는 곳을 적는다.
- 왜: 빈 폴더만 있으면 무엇을 넣을지 모른다. 담당이 정해지면 README부터 읽고 시작한다.

| 폴더 | 화면에서 보이는 곳 |
| --- | --- |
| `domains/member/` | 왼쪽 아래 Accounts |
| `domains/news/` | 탐색기, 에디터, 터미널, Command Palette |
| `domains/chat/` | 오른쪽 AI agent 창 (Codex = 전체 채팅, Claude Code = 1:1) |
| `domains/salary/` | 상태바, Extensions 패널 |
| `domains/community/`, `domains/admin/` | 미정 |

## 다른 사람이 쓰는 법

내 기능은 `domains/<도메인>/`과 `api/<도메인>.ts` 두 곳에 만든다. `domains/news/`가 견본이다.

| 파일 | 예시 (뉴스) | 내 도메인에서 |
| --- | --- | --- |
| `api/<도메인>.ts` | `getNewsCategories()`, `NewsCategory` 타입 | `api/chat.ts`에 `getChatMessages()` |
| `domains/<도메인>/use<이름>.ts` | `useNewsCategories()` | `domains/chat/useChatMessages.ts` |
| `domains/<도메인>/<변환>.ts` | `toNewsFileContent()`, `searchNewsLines()` | 서버 데이터 → 화면 모양 바꾸는 함수 |
| `domains/<도메인>/<도메인>Commands.ts` | `newsCommand` | 터미널 명령이 있으면 (#27 참고) |

- 파일 이름: 컴포넌트는 `PascalCase.tsx`, 훅은 `use` + 이름 (CONVENTION.md). 나머지 함수 파일은 지금 코드처럼 `camelCase.ts`.
- 화면 틀에 붙일 자리가 필요하면 `vscode/`를 직접 고치지 말고 팀장에게 말하거나, PR에 이유를 적고 팀장 리뷰를 받는다.
- 맡는 기능이 바뀌면 자기 폴더 `README.md`도 고친다.

## 헷갈리기 쉬운 것

- **`NewsEditor.tsx`, `NewsTerminal.tsx`는 왜 `vscode/`에**: 이름에 News가 있지만 Monaco·xterm.js를 감싸는 공용 에디터·터미널이다. 뉴스 전용 로직(기사 → 코드 변환, `news` 명령)은 `domains/news/`에 있다.
- **뉴스 수집은 프론트 폴더가 없다**: 네이버 API·스케줄러는 백엔드에만 있는 도메인이다.

## 한계·다음 이슈

- 도메인 목록·담당은 4차 회의에서 정해지면 다시 맞춘다.
- `vscode/`가 `domains/news/`를 import하는 곳(`EditorArea`, `CommandPalette`, `WelcomePage`, `ExplorerView`, `useExplorerTree`)이 있다. 다른 도메인 화면이 붙을 때 자리를 어떻게 나눌지는 아직 정하지 않았다.
