import { OPEN_FILE_LINK_PREFIX } from './MarkdownPreview'
import type { WorkspaceLayout } from './workspaceLayout'

// Welcome 탭 이름. 도움말을 .md 파일처럼 보여 준다 (#201)
export const WELCOME_FILE_NAME = 'Welcome.md'

// Welcome.md 도움말 내용 (#201). MarkdownPreview가 제목·목록·표로 그린다.
// 파일 경로는 지금 폴더 구조 테마(layout)를, 단축키는 지금 OS 모양(shortcut, 예: ⌘P / Ctrl+P)을 따른다.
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

## 1. teum은 어떤 사이트인가요
- 화면은 VSCode와 똑같이 생겼고, 에디터에는 늘 진짜 같은 코드가 떠 있습니다.
- **${shortcut('Alt+Z')}를 누르고 있는 동안에만** 그 자리에 뉴스가 보입니다. 키를 떼면 바로 코드로 돌아갑니다.
- 광고와 유료 기능이 없는 비상업 서비스입니다.
- VSCode 공식 서비스가 아닙니다. 파일 저장·Git 같은 진짜 VSCode 기능은 동작하지 않습니다.

## 2. 뉴스 보기 — 3단계
1. 왼쪽 **탐색기**에서 파일을 엽니다 → [${aiFilePath} 열기](${OPEN_FILE_LINK_PREFIX}${aiFilePath})
2. 에디터에 위장 코드가 보입니다.
3. **${shortcut('Alt+Z')}를 누르고 있으면** 기사 제목·요약이 보입니다. 기사를 누르면 원문이 새 탭으로 열립니다.

> 누르고 있기 불편하면 아래 상태바의 \`${shortcut('Alt+Z')}: Hold\`를 눌러 \`${shortcut('Alt+Z')}: Toggle\`(한 번 누르면 켜고, 다시 누르면 끔)로 바꿉니다.

> 위장 코드는 그 자리에서 원하는 코드로 고칠 수 있습니다. 고친 코드는 어디에도 저장하지 않아서 새로고침하면 원래 코드로 돌아갑니다.

> **(예정)** 기사를 누르면 새 탭 대신 이 화면 안에서 기사 본문을 글로 읽을 수 있게 바뀝니다.

| 탐색기 위치 | 내용 |
| --- | --- |
| \`${newsFolder}/\` | 뉴스 카테고리 9개 (AI, 개발, 보안, 빅테크, 스타트업, 경제, 주식, 기업인 발언, 기타) |
| \`${layout.techBlogFolderPath}/\` | 기술 블로그 9곳의 최신 글 |
| \`${layout.geekNewsFilePath}\` | GeekNews |
| \`${layout.hackerNewsFilePath}\` | Hacker News |

## 3. 검색 — Command Palette (${shortcut('Cmd+P')})
| 입력 | 하는 일 |
| --- | --- |
| \`${newsShortName}/ai\` | AI 카테고리 파일 열기 |
| \`${newsShortName}/ai:엔비디아\` | AI 기사 중 "엔비디아" 찾기 |

## 4. 터미널 명령어 (${shortcut('Cmd+J')}로 열고 닫기)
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

## 5. AI agent 창 — 채팅 (${shortcut('Cmd+Alt+B')})
에디터 탭 오른쪽 위의 Claude Code·Codex 버튼이나 ${shortcut('Cmd+Alt+B')}로 오른쪽 창을 엽니다.
- **Codex** 탭: 익명 전체 채팅
- **Claude** 탭: 친구와 1:1 채팅 (로그인 필요)

## 6. 로그인하면 더 할 수 있는 것
- 키워드 구독 → [키워드 파일](${OPEN_FILE_LINK_PREFIX}${layout.keywordFilePath})에서 구독한 키워드의 기사만 모아 보기
- 커뮤니티: 왼쪽 Extensions에서 GitHub Pull Requests를 설치하면 글이 PR 모양으로 보입니다
- 마이페이지 (왼쪽 아래 계정 아이콘): 내 정보, 친구 관리
- 미니게임: 오목 실시간 대전, 디펜스, 랭킹

## 7. 단축키
| 단축키 | 하는 일 |
| --- | --- |
| \`Z\` | 뉴스 보기 |
| \`${shortcut('Cmd+P')}\` | Command Palette |
| \`${shortcut('Cmd+B')}\` | 왼쪽 사이드바 열기/닫기 |
| \`${shortcut('Cmd+J')}\` | 터미널 열기/닫기 |
| \`${shortcut('Cmd+Alt+B')}\` | AI agent 창 열기/닫기 |
| \`${shortcut('Cmd+,')}\` | 설정 (테마 바꾸기) |

> 이 도움말은 메뉴 **Help → Welcome (도움말)** 에서 다시 볼 수 있습니다.
`
}
