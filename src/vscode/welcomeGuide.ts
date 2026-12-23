import { OPEN_FILE_LINK_PREFIX } from './MarkdownPreview'
import { formatShortcut } from './platform'
import type { WorkspaceLayout } from './workspaceLayout'

// Welcome 탭 이름. 도움말을 .md 파일처럼 보여 준다 (#201)
export const WELCOME_FILE_NAME = 'Welcome.md'

// 뉴스 보기 키 (useRevealKey). 도움말 곳곳에 Mac·Windows 모양을 함께 적는다 (#221)
const REVEAL_KEY = 'Mac ⌥X · Windows Alt+X'

// 단축키 표에 적을 단축키 (useWorkbenchLayout·Workbench가 실제로 받는 키와 맞춘다).
// keys는 platform.ts의 한 가지 모양으로 적고, 표에는 Mac·Windows 모양을 둘 다 보여 준다 (#221)
const SHORTCUTS = [
  { keys: 'Alt+X', action: '뉴스 보기 (누르고 있는 동안)' },
  { keys: 'Cmd+P', action: 'Command Palette (파일·기사 검색)' },
  { keys: 'Cmd+B', action: '왼쪽 사이드바 열기/닫기' },
  { keys: 'Cmd+J', action: '터미널 열기/닫기' },
  { keys: 'Cmd+Alt+B', action: 'AI agent 창 열기/닫기' },
  { keys: 'Cmd+,', action: '설정 (테마 바꾸기)' },
]

// SHORTCUTS를 마크다운 표의 줄로 바꾼다. 예) | 뉴스 보기 | `⌥X` | `Alt+X` |
function toShortcutRows(): string {
  return SHORTCUTS.map(
    ({ keys, action }) =>
      `| ${action} | \`${formatShortcut(keys, 'mac')}\` | \`${formatShortcut(keys, 'windows')}\` |`,
  ).join('\n')
}

// Welcome.md 도움말 내용 (#201). MarkdownPreview가 제목·목록·표로 그린다.
// 파일 경로는 지금 폴더 구조 테마(layout)를, 본문 단축키는 지금 OS 모양(shortcut, 예: ⌘P / Ctrl+P)을 따른다.
// 뉴스 보기 키와 맨 아래 단축키 표는 OS와 상관없이 Mac·Windows를 함께 적는다 (#221).
// 기능이 바뀌면 이 글도 같이 고친다 (터미널 명령어는 fileCommands.ts·newsCommands.ts와 맞춘다)
export function getWelcomeGuide(
  layout: WorkspaceLayout,
  shortcut: (keys: string) => string,
): string {
  const newsFolder = layout.newsFolderPath
  const aiFileName = layout.toNewsFileName('ai')
  const aiFilePath = `${newsFolder}/${aiFileName}`
  const newsShortName = newsFolder.slice(newsFolder.lastIndexOf('/') + 1)

  return `# teum 사용 가이드

> VSCode처럼 보이는 화면에서 오늘의 개발 소식을 몰래 보는 뉴스 서비스입니다.
> AI에게 일을 맡기고 기다리는 동안 잠깐 리프레시하세요.

## 빠른 시작 — 이것만 알면 됩니다
1. 왼쪽 **탐색기**에서 뉴스 파일을 엽니다 → [${aiFilePath} 열기](${OPEN_FILE_LINK_PREFIX}${aiFilePath})
2. 에디터에는 진짜 같은 코드만 보입니다. **고장이 아니라 위장 화면입니다.**
3. **키보드에서 뉴스 보기 키를 누르고 있는 동안** 그 자리에 뉴스가 보입니다. 키를 떼면 바로 코드로 돌아갑니다.

| | Mac | Windows |
| --- | --- | --- |
| 뉴스 보기 (누르고 있기) | \`⌥X\` (Option + X) | \`Alt+X\` |

## 1. teum은 어떤 사이트인가요
- 화면은 VSCode와 똑같이 생겼고, 에디터에는 늘 진짜 같은 코드(위장 코드)가 떠 있습니다.
- **뉴스 보기 키(${REVEAL_KEY})를 누르고 있는 동안에만** 그 자리에 뉴스가 보입니다.
- 광고와 유료 기능이 없는 비상업 서비스입니다.
- VSCode 공식 서비스가 아닙니다. 파일 저장·Git 같은 진짜 VSCode 기능은 동작하지 않습니다.

### 왼쪽 아이콘 줄 — 무엇을 누르면 되나요
화면 맨 왼쪽 세로 아이콘 줄입니다. 아이콘에 마우스를 올리면 이름이 보입니다.

| 위치 | 아이콘 이름 | 누르면 |
| --- | --- | --- |
| 위에서 1번째 (종이 두 장) | Explorer | 탐색기. 뉴스·기술 블로그·테크 피드 파일이 여기 있습니다 |
| 위에서 2번째 (돋보기) | Search | 기사 검색 |
| 위에서 5번째 (네모 블록 4개) | Extensions | **미니게임 목록** (아래 6번) |
| 맨 아래 (사람 모양) | Accounts | 로그인·회원가입, 로그인 뒤에는 마이페이지·구독 키워드 |
| 맨 아래 (톱니바퀴) | Manage | 설정 (테마·글자 크기 바꾸기) |

> Source Control·Run and Debug·Containers는 VSCode처럼 보이게 하려고 둔 아이콘이라 눌러도 아무 기능이 없습니다.

## 2. 뉴스 보기
1. 왼쪽 **탐색기**에서 파일을 엽니다 → [${aiFilePath} 열기](${OPEN_FILE_LINK_PREFIX}${aiFilePath})
2. 에디터에 위장 코드가 보입니다.
3. **${REVEAL_KEY}를 누르고 있으면** 기사 제목·요약이 보입니다. 기사를 누르면 원문이 새 탭으로 열립니다.

> 누르고 있기 불편하면 아래 상태바의 \`${shortcut('Alt+X')}: Hold\`를 눌러 \`${shortcut('Alt+X')}: Toggle\`(한 번 누르면 켜고, 다시 누르면 끔)로 바꿉니다.

> 위장 코드는 그 자리에서 원하는 코드로 고칠 수 있습니다. 고친 코드는 어디에도 저장하지 않아서 새로고침하면 원래 코드로 돌아갑니다.

> **(예정)** 기사를 누르면 새 탭 대신 이 화면 안에서 기사 본문을 글로 읽을 수 있게 바뀝니다.

| 탐색기 위치 | 내용 |
| --- | --- |
| \`${newsFolder}/\` | 뉴스 카테고리 9개 (AI, 개발, 보안, 빅테크, 스타트업, 경제, 주식, 기업인 발언, 기타) |
| \`${layout.techBlogFolderPath}/\` | 기술 블로그 9곳의 최신 글 |
| \`${layout.geekNewsFilePath}\` | GeekNews |
| \`${layout.hackerNewsFilePath}\` | Hacker News |

## 3. 키워드 구독 — 관심 있는 키워드의 글만 모아 보기
뉴스와 테크 피드(GeekNews·Hacker News)는 따로 구독하고, 각각 최대 10개까지 구독할 수 있습니다. 뉴스 키워드 구독은 로그인해야 합니다.

| | 뉴스 | 테크 피드 |
| --- | --- | --- |
| 키워드 고르기 | [${layout.keywordFilePath}](${OPEN_FILE_LINK_PREFIX}${layout.keywordFilePath}) | [${layout.techFeedKeywordsFilePath}](${OPEN_FILE_LINK_PREFIX}${layout.techFeedKeywordsFilePath}) |
| 구독한 글 보기 | [${layout.subscribedNewsFilePath}](${OPEN_FILE_LINK_PREFIX}${layout.subscribedNewsFilePath}) | [${layout.techFeedSubscribedFilePath}](${OPEN_FILE_LINK_PREFIX}${layout.techFeedSubscribedFilePath}) |

1. **키워드 파일**을 엽니다. 위장 코드 없이 구독할 수 있는 키워드 목록이 바로 보입니다.
2. 구독할 키워드가 적힌 줄의 **줄 번호 왼쪽 빈칸**을 누릅니다. 디버깅 브레이크포인트처럼 **빨간 점**이 찍히면 구독된 것입니다.
3. 빨간 점을 다시 누르면 점이 사라지고 구독이 풀립니다.
4. 같은 폴더의 **구독한 글 파일**을 엽니다. 다른 뉴스 파일처럼 ${REVEAL_KEY}를 누르고 있으면 구독한 키워드의 글이 최신순으로 보입니다.

> 로그인하지 않고 뉴스 키워드 줄 옆을 누르면 로그인 창이 열립니다.

> 테크 피드 구독한 글 파일에서는 키워드 배열 이름에 마우스를 0.3초 올리거나 누르면, 그 키워드의 글 전체를 작은 창으로 볼 수 있습니다.

## 4. 검색 — Command Palette (${shortcut('Cmd+P')})
| 입력 | 하는 일 |
| --- | --- |
| \`${newsShortName}/ai\` | AI 카테고리 파일 열기 |
| \`${newsShortName}/ai:엔비디아\` | AI 기사 중 "엔비디아" 찾기 |

## 5. 터미널 명령어 (${shortcut('Cmd+J')}로 열고 닫기)
진짜 쉘이 아니라 정해진 명령어만 알아듣습니다. 모르면 \`help\`를 입력하세요.

| 명령어 | 하는 일 |
| --- | --- |
| \`cd ${newsFolder}\` | 뉴스 폴더로 이동 (\`cd ..\` 위로) |
| \`ls\` | 지금 폴더의 파일 목록 |
| \`cat ${aiFileName}\` | 파일(기사 목록) 보기 |
| \`head ${aiFileName}\` | 기사 제목만 10개 |
| \`grep 엔비디아\` | 지금 폴더 아래에서 키워드 찾기 |
| \`news ls\` | 카테고리 목록 |
| \`news ls ai\` | 카테고리의 기사 목록 |
| \`news cat 3\` | 3번 기사 보기 |
| \`news grep 엔비디아\` | 전체 기사에서 키워드 검색 |
| \`news bookmark 3\` | 3번 기사 북마크 |
| \`help\` | 전체 명령어 보기 |
| \`clear\` | 화면 지우기 |

## 6. 미니게임 — Extensions
VSCode의 확장 마켓 모양 안에 미니게임이 들어 있습니다. **설치 버튼은 없고, 누르면 바로 열립니다.** 로그인하지 않아도 할 수 있고, 로그인하면 기록이 남습니다.

1. 왼쪽 아이콘 줄의 **위에서 5번째, 네모 블록 4개 모양 아이콘(Extensions)**을 누릅니다.
2. 사이드바에 **INSTALLED** 목록으로 게임 5개가 보입니다. 하고 싶은 게임 칸을 누릅니다.
3. 에디터에 \`localhost:5173/게임이름\` 주소의 탭이 열리고 게임이 시작됩니다.
4. 다른 파일을 보면서 하고 싶으면 주소 줄 오른쪽 끝의 **창 두 개 겹친 아이콘(Open in Small Window)**을 누릅니다. 게임이 화면 오른쪽 아래 작은 창으로 떠서, 뉴스를 보면서도 계속할 수 있습니다. 작은 창은 오른쪽 위 X로 닫습니다.

> 맨 위 검색창(Search Extensions in Marketplace)은 모양만 있고 동작하지 않습니다. 목록에서 바로 고르세요.

| 게임 | 내용 |
| --- | --- |
| 오목 | 다른 사람과 실시간 대전. 점수·티어·랭킹 |
| 천년의 대장간 | 무기를 강화해 컬렉션 모으기 |
| HTTP 상태 코드 | 응답 줄의 빈칸을 채우는 10문제 퀴즈 |
| 포트 번호 | 기본 포트와 서비스를 짝짓는 10문제 퀴즈 |
| 지뢰찾기 | 버그가 숨은 칸을 피해 판 열기 |

## 7. 채팅 · 친구 · 커뮤니티 — 준비 중
> **(예정)** 아직 만드는 중인 기능입니다. 완성되면 이 도움말에 사용법을 적습니다.

- **채팅**: 에디터 탭 오른쪽 위 Claude Code·Codex 버튼이나 ${shortcut('Cmd+Alt+B')}로 여는 오른쪽 AI agent 창에서 합니다. **Codex** 탭은 익명 전체 채팅, **Claude** 탭은 친구와 1:1 채팅입니다.
- **친구**: 친구 코드로 친구를 추가하고, 마이페이지에서 친구 목록을 관리합니다.
- **커뮤니티**: Extensions에서 GitHub Pull Requests를 켜면 자유게시판 글이 PR 목록처럼 보입니다.

## 8. 로그인하면 더 할 수 있는 것
- 키워드 구독: 관심 키워드의 글만 모아 보기 (위 3번)
- 미니게임 기록·랭킹 (위 6번)
- 마이페이지 (왼쪽 아래 계정 아이콘): 내 정보

## 9. 단축키
Mac의 ⌘(Command)는 Windows의 Ctrl, Mac의 ⌥(Option)는 Windows의 Alt입니다.

| 하는 일 | Mac | Windows |
| --- | --- | --- |
${toShortcutRows()}

> 이 도움말은 접속할 때마다 열립니다. 닫은 뒤에는 메뉴 **Help → Welcome (도움말)** 에서 다시 볼 수 있습니다.
`
}
