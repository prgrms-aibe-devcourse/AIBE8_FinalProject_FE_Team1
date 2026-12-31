# 프론트엔드 구조

VSCode처럼 **보이기만** 하는 뉴스 화면이다. 화면 컴포넌트(`vscode/`)는 팀장이 만들고,
각 도메인 담당자는 그 화면에 채울 내용을 `domains/<도메인>/`과 `api/<도메인>.ts`에 만든다.

## 실행

저장소 맨 위에서 실행한다.

```bash
cp .env.example .env   # 처음 한 번
npm install
npm run dev            # http://localhost:5173
```

## 검사 (CI)

dev에 PR을 올리면 GitHub Actions(`.github/workflows/frontend-ci.yml`)가 아래 4가지를 자동으로 실행한다.
PR 아래에 ✅가 떠야 병합한다. ❌면 Details에서 실패한 단계를 보고 고친다.

| 명령어 | 도구 | 무엇을 검사하나 |
| --- | --- | --- |
| `npm run lint` | oxlint | 실수하기 쉬운 코드 습관 (안 쓰는 변수, 항상 참인 조건문) |
| `npm run typecheck` | TypeScript | 타입이 맞는지 (잘못된 props, 틀린 import 경로) |
| `npm run build` | Vite | 배포할 파일이 실제로 만들어지는지 |
| `npm run format:check` | Prettier | 코드 모양이 팀 규칙과 같은지 (`npm run format`으로 자동 정리) |

CI 결과를 기다리지 않고 미리 확인하고 싶으면 저장소 맨 위에서 직접 실행해도 된다.

## 폴더 한눈에 보기

```txt
src/
  api/          서버와 이야기하는 곳 (우편실)
  vscode/       VSCode 부품 — 화면 컴포넌트 전부 (건물 뼈대·가구) ← 팀장
  domains/      부품에 채울 내용 (가구에 넣을 물건) ← 각 담당자
  shared/       vscode/와 domains/가 같이 쓰는 화면 아닌 코드 (공구함) ← 팀장
  styles/       VSCode 색 변수 (theme.css)
```

| 폴더 | 무엇을 두나 | 누가 고치나 |
| --- | --- | --- |
| `api/client.ts` | axios 인스턴스. 서버 주소(`VITE_API_BASE_URL`), 나중에 로그인 토큰·401 처리 | 팀장 |
| `api/<도메인>.ts` | 그 도메인의 서버 요청 함수 (`getNewsCategories()` 같은). 서버 API가 아직 없으면 여기서만 더미를 돌려준다 | 도메인 담당자 |
| `vscode/` | 화면 컴포넌트(`.tsx`) 전부: 탐색기, 탭, 에디터, 터미널, 패널, 상태바, Command Palette, Quick Pick, 모달 틀, 아이콘 | 팀장 (고칠 때는 PR에 이유 + 팀장 리뷰) |
| `domains/<도메인>/` | 데이터 받아 오기(훅), 에디터에 보일 파일 내용 만들기, 탐색기 파일 경로, 터미널 명령어 | 도메인 담당자 |
| `shared/` | 화면과 상관없이 `vscode/`와 `domains/`가 같이 쓰는 코드: 뉴스처럼 보는 파일의 언어 모양(`newsCodeStyles.ts`), 새로고침해도 남는 상태(`useStoredState.ts`), 키워드 파일의 구독과 직접 쓴 단어(`useKeywordSubscription.ts`, `keywordLines.ts`) | 팀장 (고칠 때는 PR에 이유 + 팀장 리뷰) |

## 도메인 폴더

폴더마다 `README.md`에 맡는 기능과 화면 위치가 적혀 있다.

| 폴더 | 도메인 | VSCode 화면에서 보이는 곳 | 담당 |
| --- | --- | --- | --- |
| `domains/news/` | 뉴스 카테고리 파일, 키워드 검색·구독, `keywords.ts`, 터미널 `news` 명령어 | 탐색기 `src/news/`, 에디터, 터미널, Command Palette | 태민 (검색·터미널은 영서) |
| `domains/blog/` | 기술 블로그 | 탐색기 `src/tech-blog/toss.tsx` 등 회사 파일 | 현정 |
| `domains/techfeed/` | 테크 피드 (GeekNews·Hacker News) | 탐색기 `src/techfeed/ko·en/` | 지웅 |
| `domains/job/` | 채용공고 | 탐색기 `src/jobs/` | 지웅 |
| `domains/member/` | 로그인·회원가입, 마이페이지, 설정 저장 | 화면 위쪽 선택창(Quick Pick), 왼쪽 아래 계정 메뉴 | 영서 |
| `domains/friend/` | 친구, 차단 | 마이페이지 모달의 Friends 목차 | 영서 |
| `domains/chat/` | 전체 채팅, 1:1 채팅 | 오른쪽 AI agent 창 (Codex = 전체 채팅, Claude = 1:1) | 영서 |
| `domains/salary/` | 월급 현황 | 왼쪽 아이콘 줄의 시계 | 현정 |
| `domains/community/` | 자유게시판, 신고 | 활동 막대의 Containers → 에디터 탭 `localhost:5173/community` (이슈 트래커 모양) | 영서 |
| `domains/game/` | 미니게임 | Extensions 패널에서 설치 → 에디터 탭 | 영서 |
| `domains/admin/` | 게시글·회원 관리 | 미정 | 영서 |
| `domains/policy/` | 이용약관, 개인정보처리방침 | 메뉴 Help | 영서 |

뉴스 수집(네이버 API, 스케줄러, 중복 기사 묶기)은 백엔드에만 있는 도메인이라 프론트 폴더가 없다.

## 규칙 3가지

1. **서버 요청은 `api/`에서만.** 컴포넌트에서 `fetch`나 `axios`를 직접 쓰지 않고, `api/client.ts`의 `apiClient`를 쓴다.
2. **도메인끼리는 서로 import하지 않는다.** 채팅 코드가 뉴스 코드를 가져다 쓰면, 뉴스를 고쳤을 때 채팅이 깨진다. 다른 도메인 데이터가 필요하면 `api/`로 받는다.
3. **화면 컴포넌트는 `vscode/`, 내용은 `domains/`.** 도메인 코드는 데이터를 받아 오고 화면에 보일 내용을 만든다. 새 부품(컴포넌트)이 필요하면 팀장에게 말하거나, PR에 이유를 적는다.

## 데이터가 화면까지 오는 길 (뉴스 예시)

```txt
api/client.ts            axios 인스턴스
  ↓
api/news.ts              getNewsCategories()  ← 지금은 샘플을 돌려준다. 백엔드가 생기면 이 함수 안만 바꾼다
  ↓
domains/news/useNewsCategories.ts   화면이 열릴 때 한 번 받아 온다 (실패하면 상태바에 "Failed to load news")
  ↓
vscode/useWorkbench.ts   화면 전체의 상태를 모으는 훅. App이 한 번 부른다
  ↓
vscode/Workbench.tsx     받은 뉴스를 탐색기·에디터·시작 화면·Command Palette·터미널에 나눠 준다
```

새 도메인도 같은 순서로 만든다: `api/<도메인>.ts`에 요청 함수(서버 API가 없으면 더미) → `domains/<도메인>/`에 훅·파일 내용 → `vscode/` 부품에 붙이기.

도메인 코드는 처음부터 `api/` 함수를 불러 실제로 받아 오는 모양으로 쓴다. 백엔드 API가 생기면 `api/<도메인>.ts` 함수 안만 `apiClient` 호출로 바꾸고, `domains/`·`vscode/`는 고치지 않는다.

## `vscode/` 파일 안내

| 파일 | 화면 |
| --- | --- |
| `useWorkbench.ts` | 화면 전체의 상태와 동작: 열린 탭, 탐색기, 뉴스, 구독, 로그인, 설정, 모달, 알림. `App.tsx`가 한 번 부른다 |
| `Workbench.tsx` | 전체 배치. `useWorkbench`의 결과를 받아 그리기만 한다 |
| `TitleBar.tsx` | 맨 위 줄. 가운데 검색창(누르면 Command Palette), 오른쪽 레이아웃 버튼 |
| `MacWindowButtons.tsx` | 맥 모양 창 버튼(빨강, 노랑, 초록). IntelliJ 화면도 같이 쓴다 |
| `ActivityBar.tsx` | 맨 왼쪽 아이콘 줄 |
| `SideBar.tsx`, `ExplorerView.tsx` | 왼쪽 사이드바, 탐색기 (파일·폴더 만들기, 우클릭 메뉴) |
| `useExplorerView.ts`, `NameInput.tsx` | 파일 트리의 상태와 동작(펼치기, 만들기, 이름 바꾸기, 우클릭), 이름 적는 칸. 탐색기와 IntelliJ의 Project 창이 같이 쓴다 |
| `ideMode.ts` | VSCode 화면과 IntelliJ 화면 중 어느 것인지 |
| `EditorArea.tsx`, `EditorTabs.tsx`, `NewsEditor.tsx` | 가운데 에디터, 탭, Monaco 에디터 |
| `useFileEditor.ts`, `FilePopovers.tsx` | 파일 탭에 보일 내용, 구독 점, 기사 창을 정하는 훅과 기사 창 |
| `WelcomePage.tsx` | 처음 열리는 Welcome 탭 |
| `Panel.tsx`, `NewsTerminal.tsx` | 아래 패널, xterm.js 터미널 (글자 입력, ↑↓ 이전 명령, 결과 표시) |
| `useTerminals.ts` | 열려 있는 터미널 목록과 지금 보는 터미널. VSCode 화면의 패널과 IntelliJ 화면의 Terminal 창이 같이 쓴다 |
| `terminalCommand.ts` | 터미널 명령어 하나의 모양(`TerminalCommand`)과 결과 함수 `success`·`failure` |
| `terminalCommandRegistry.ts` | 등록된 명령어 목록, 입력을 알맞은 명령으로 보내는 실행기, `help`·`clear` |
| `AgentChat.tsx`, `agentTabs.tsx` | AI agent 창의 대화와 탭 목록. 보조 사이드바와 IntelliJ의 AI Chat 창이 같이 쓴다 |
| `SecondarySideBar.tsx` | 오른쪽 AI agent 창 (채팅 자리) |
| `CodexChat.tsx` | AI agent 창의 Codex 탭 내용 (익명 전체 채팅 조회와 이전 메시지 더 보기와 보내기와 다시 보내기와 실시간 받기와 연결 끊김 표시와 Chats 처음 화면) |
| `CodexChatHeader.tsx` | Codex 탭의 제목 줄 (메뉴 아이콘 네 개) |
| `CodexChatHistory.tsx` | Codex 탭의 시계 아이콘이 여는 대화 목록과 검색창 |
| `CodexChatRow.tsx` | Codex 탭의 대화 한 줄 (처음 화면과 대화 목록) |
| `isAtBottom.ts` | 스크롤되는 영역의 맨 아래를 보고 있는지 확인하는 함수 (Codex 탭과 Claude Code 탭) |
| `isNearTop.ts` | 스크롤되는 영역의 맨 위에 가까운지 확인하는 함수 (Codex 탭과 Claude Code 탭) |
| `useCloseOnOutsideClick.ts` | 메뉴 밖을 누르거나 Esc를 누르면 닫는 훅 (ContextMenu와 CodexChatHistory) |
| `ClaudeCodeChat.tsx` | AI agent 창의 Claude Code 탭 내용 (친구·대화방 목록과 안 읽은 메시지 수, 지난 대화방 구분, 채팅방 나가기, 1:1 대화 조회·이전 메시지 더 보기·보내기·실시간 받기) |
| `ChatDateLine.tsx` | 채팅에서 날짜가 바뀌는 자리의 물결 날짜 줄 (Codex 탭과 Claude Code 탭) |
| `CountBadge.tsx` | 새로 온 것의 개수를 적는 배지 (Codex 탭과 Claude Code 탭, AI agent 창을 여는 버튼, 1:1 대화 목록) |
| `CommandPalette.tsx` | ⌘P 검색창 (cmdk) |
| `StatusBar.tsx` | 맨 아래 상태바 |
| `SalaryStatus.tsx`, `SalaryDialog.tsx`, `OvertimeDialog.tsx`, `SalaryCalendar.tsx` | 왼쪽 아이콘 줄의 시계, 연봉 입력 창, 월급 현황 창과 그 안의 달력 |
| `PlaceholderView.tsx` | 아직 기능이 없는 사이드바 화면의 VSCode 모양 |
| `use*.ts` | 레이아웃 열고 닫기, 탭, 탐색기 트리, 저장 안 한 파일 상태 |

외부 UI 라이브러리는 감싸는 파일 하나에서만 쓴다: Monaco는 `NewsEditor.tsx`, xterm.js는 `NewsTerminal.tsx`, cmdk는 `CommandPalette.tsx`.

## `intellij/` 파일 안내

IntelliJ처럼 보이는 화면이다. 설정의 IDE에서 IntelliJ를 고르면 열린다.
상태와 동작은 `vscode/useWorkbench.ts`에서 받아 쓰고, `intellij/`에는 그리는 코드만 둔다.
새 기능을 넣을 때는 `useWorkbench`에 동작을 넣고 두 화면에 버튼을 하나씩 붙인다.

| 파일 | 하는 일 |
| --- | --- |
| `IntellijWorkbench.tsx` | 전체 배치. `vscode/Workbench.tsx`와 짝이다. 색 변수(`--ide-…`)와, 같이 쓰는 부품의 색을 바꾸는 `--vscode-…` 값도 여기 CSS에 있다 |
| `IdeToolbar.tsx`, `AccountButton.tsx` | 맨 위 도구 줄과 계정 버튼. 계정 메뉴 항목은 `vscode/accountMenu.ts`를 같이 쓴다 |
| `ToolbarMenuButton.tsx` | 누르면 메뉴가 열리는 버튼(메인 메뉴, 계정, 설정). 메인 메뉴 항목은 `vscode/appMenus.ts`를 같이 쓴다 |
| `SearchEverywhere.tsx`, `FindToolWindow.tsx` | 전체 검색 창(`vscode/CommandPalette.tsx`의 모양만 바꿈)과 아래쪽 Find 창(`vscode/useNewsSearch.ts`로 찾음) |
| `useIdeShortcuts.ts` | IntelliJ 화면에만 있는 단축키(Shift 두 번, Option+F12) |
| `useTerminalFocus.ts` | 터미널을 열면 바로 입력할 수 있게 포커스를 옮길지 정한다 |
| `useMaximizedTerminal.ts` | Terminal 창을 크게 볼지 정한다. 다른 탭이나 옆 창을 열면 원래 크기로 돌아온다 |
| `useRoomForAiChat.ts` | AI Chat 창을 열 때 에디터 자리가 거의 없으면 왼쪽 창을 닫는다 |
| `SettingsDialog.tsx` | Settings 창. 설정 항목은 `vscode/settingItems.tsx`, 마이페이지 내용은 `vscode/MyPageContent.tsx`를 같이 쓴다 |
| `PluginList.tsx` | Settings 창의 Plugins(게임 목록). 게임 화면은 VSCode 화면과 같은 것을 쓴다 |
| `NotificationBalloon.tsx` | 오른쪽 아래 알림 풍선 |
| `StepDialog.tsx` | 로그인과 회원가입 창. 단계별 동작은 `vscode/useQuickInputStep.ts`를 같이 쓴다 |
| `ToolStripe.tsx` | 왼쪽과 오른쪽 가장자리의 아이콘 줄 |
| `RunToolWindow.tsx`, `useRunProcess.ts` | 아래쪽 Run 창과, 도구 줄이 같이 쓰는 실행 상태와 로그. 실제로 실행하지 않고 보이기만 한다 |
| `runConfigurations.ts`, `runLogs.ts` | 폴더 구조 테마마다 보여 줄 실행 설정 이름과 로그 내용 |
| `ServicesToolWindow.tsx` | 아래쪽 Services 창. VSCode 화면의 Containers와 짝이고, community를 더블 클릭하면 자유게시판이 열린다 |
| `CommitToolWindow.tsx` | 왼쪽 Commit 창. 게임 목록을 커밋할 파일 목록처럼 보여 준다. 열린 창은 VSCode 화면의 Extensions와 이어진다 |
| `ProjectToolWindow.tsx`, `projectTree.ts` | 왼쪽 Project 창과, 폴더와 파일을 줄로 바꾸는 함수 |
| `doubleClick.ts` | 이어서 누른 횟수로 더블 클릭인지 판단하는 함수 |
| `EditorPane.tsx`, `IdeFileEditor.tsx` | 탭과 에디터. 파일에 보여 줄 내용은 `vscode/useFileEditor.ts`가 정한다 |
| `TerminalToolWindow.tsx` | 아래쪽 Terminal 창 |
| `IdeStatusBar.tsx` | 파일 경로가 보이는 상태 바 |
| `ideIcons.ts`, `IdeIcon.tsx`, `fileKinds.ts`, `ideFileIcons.ts` | 아이콘. 새 아이콘은 `icons/`에 넣고 `ideIcons.ts`와 `LICENSES.md`에 적는다 |

## 지금 동작하는 것

- VSCode 모양 화면: 사이드바·패널·AI agent 창 열고 닫기, VSCode 단축키
- 탐색기: 카테고리 파일(`사회.mjs`, `IT.mjs` …) 열기, 파일·폴더 만들기·이름 바꾸기·삭제 (뉴스 파일은 막힘)
- 에디터: 기사를 코드 모양으로 읽기 전용 표시, VSCode와 같은 색, 직접 만든 파일에 입력·⌘S
- 위장 코드: 카테고리마다 다른 코드(`folderThemes/disguiseRoles.ts`, `folderThemes/disguiseCode/`), 그 자리에서 고치기 (메모리에만 두고 저장하지 않음), Alt+X(맥은 ⌥X)로 뉴스 보기
- 터미널: `news ls`, `news cat <번호>`, `news grep <키워드>`, `help`, `clear`
- Command Palette: 키워드 검색 → 파일 열고 그 줄로 이동·강조

## 모양만 있고 동작하지 않는 것

필요한 도메인 담당자가 기능을 붙인다.

| 화면 | 붙일 도메인 (예상) |
| --- | --- |
| AI agent 창의 Claude Code 탭 제목 줄의 사용법·책갈피 아이콘 | chat |
| 터미널 `news bookmark` (지금은 "로그인한 뒤 쓸 수 있습니다") | news + member |
| Accounts, Manage(톱니바퀴) 아이콘 | member |
| 사이드바 Search, Extensions | news(검색), 모양만 유지(Extensions) |
| 사이드바 Source Control, Run and Debug, Containers | 모양만 유지 |
| Welcome의 New File / Open / Clone, 패널의 Problems·Output 등 | 모양만 유지 |

## 터미널 명령어 추가하는 법

터미널 엔진(`vscode/`)은 고치지 않고, 자기 도메인 폴더에 명령을 만들어 등록 목록에 한 줄만 추가한다.
견본은 `domains/news/newsCommands.ts`의 `newsCommand`다.

```ts
// domains/job/jobCommands.ts (예시)
import { failure, success, type TerminalCommand } from '../../vscode/terminalCommand'

export const jobCommand: TerminalCommand = {
  name: 'job',                             // 'job count'의 첫 단어
  usage: ['job count            오늘 새 채용공고 수'], // help에 자동으로 나온다
  run: async ([subcommand = '']) => {      // 'job count' → ['count']
    if (subcommand !== 'count') {
      return failure('usage: job count')
    }
    const count = await getTodayJobCount() // api/job.ts
    return success([`오늘 새 채용공고: ${count}건`])
  },
}
```

```ts
// vscode/terminalCommandRegistry.ts
const TERMINAL_COMMANDS: TerminalCommand[] = [newsCommand, jobCommand] // 한 줄 추가
```

- 결과는 `success(줄 목록)` 또는 `failure(메시지)`로 돌려준다. 실패면 프롬프트 앞에 빨간 ⊗가 붙는다.
- 서버 요청이 실패해서 에러가 나도 터미널은 멈추지 않고 "명령을 실행하지 못했습니다"를 보여준다.
- 명령에 뉴스 말고 다른 값(예: 로그인 정보)이 필요하면 `CommandContext`에 추가해 달라고 팀장에게 말한다.
- 도메인은 다른 도메인을 import하지 않지만, 명령어 모양(`vscode/terminalCommand.ts`)은 가져다 쓴다.
