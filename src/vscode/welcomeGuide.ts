import type { IdeMode } from './ideMode'
import { OPEN_FILE_LINK_PREFIX } from './MarkdownPreview'
import { formatShortcut } from './platform'
import { EASY_WELCOME_TAB_ID, WELCOME_TAB_ID } from './useEditorTabs'
import type { WorkspaceLayout } from './workspaceLayout'
import { EASY_README_PATH, README_PATH, WORKSPACE_NAME } from './workspaceFiles'

// 도움말 탭 하나: 탭에 보이는 파일 이름과 마크다운 글을 만드는 함수
export type WelcomeGuide = {
  fileName: string
  // 글에 적는 파일 경로가 폴더 구조 테마를 따라 바뀌므로 지금 배치(layout)를 받는다
  toMarkdown: (layout: WorkspaceLayout) => string
}

// 두 화면에서 이름과 위치가 다른 곳. 나머지 글은 같다
type ScreenWords = {
  // 도움말 탭의 파일 이름
  developerFileName: string
  easyFileName: string
  screen: string
  fileList: string
  // 파일 목록에서 파일을 여는 방법. '이름을 ___ 똑같이 열립니다'에 들어간다
  openFromFileList: string
  account: string
  games: string
  // IntelliJ 화면에만 있는 안내. VSCode 화면에서는 빈 글이다.
  // 개발자용은 터미널 명령어 아래에(게임과 실행 버튼), 비개발자용은 미니게임 아래에(실행 버튼) 들어간다
  developerExtras: string
  easyExtras: string
  fontSize: string
  helpMenu: string
  shortcuts: Shortcut[]
}

type Shortcut = { keys: string; action: string }

// 단축키 표에 적을 단축키 (useWorkbenchLayout·Workbench가 실제로 받는 키와 맞춘다).
// keys는 platform.ts의 한 가지 모양으로 적고, 표에는 Mac·Windows 모양을 둘 다 보여 준다 (#221)
const REVEAL_SHORTCUT: Shortcut = {
  keys: 'Alt+X',
  action: '**뉴스 보기 (누르고 있는 동안)**',
}
const SETTINGS_SHORTCUT: Shortcut = {
  keys: 'Cmd+,',
  action: '설정 (테마 바꾸기)',
}

const SCREEN_WORDS: Record<IdeMode, ScreenWords> = {
  vscode: {
    developerFileName: 'Welcome.md',
    easyFileName: 'Welcome-easy.md',
    screen: 'VSCode처럼 보이는 화면',
    fileList: '왼쪽 **탐색기**',
    openFromFileList: '눌러도',
    account: '화면 **왼쪽 맨 아래 사람 모양**을 눌러 로그인합니다.',
    games:
      '화면 맨 왼쪽 세로 아이콘 줄에서 **네모 블록 4개 모양**을 누르면 게임 목록이 나옵니다.',
    developerExtras: '',
    easyExtras: '',
    fontSize: '왼쪽 맨 아래 톱니바퀴 → **Settings** → **Font Size**',
    helpMenu: 'Mac 모양 화면에서는 왼쪽 위 ☰ 를 누르면 메뉴가 나옵니다.',
    shortcuts: [
      REVEAL_SHORTCUT,
      { keys: 'Cmd+P', action: '파일 · 기사 검색' },
      { keys: 'Cmd+B', action: '왼쪽 사이드바 열기/닫기' },
      { keys: 'Cmd+J', action: '터미널 열기/닫기' },
      { keys: 'Cmd+Alt+B', action: 'AI agent 창 열기/닫기' },
      SETTINGS_SHORTCUT,
    ],
  },
  intellij: {
    developerFileName: 'README.md',
    easyFileName: 'README-easy.md',
    screen: 'IDE처럼 보이는 화면',
    fileList: '왼쪽 **Project** 창',
    openFromFileList: '**더블 클릭**해도',
    account: '화면 **오른쪽 위 사람 모양**을 눌러 로그인합니다.',
    games:
      '화면 맨 왼쪽 세로 아이콘 줄의 두 번째 버튼 **Commit (게임)** 을 누르면 게임 목록이 나오고, 게임 이름을 **더블 클릭**하면 열립니다. 화면 오른쪽 위 톱니바퀴 → **Plugins...** 에서도 볼 수 있습니다.',
    developerExtras: `
### 미니게임
왼쪽 아이콘 줄의 **Commit (게임)** 버튼을 누르면 게임 목록이 나오고, 게임 이름을 **더블 클릭**하면 열립니다. 오목, 천년의 대장간, HTTP 상태 코드, 포트 번호, 지뢰찾기가 있습니다.
오른쪽 위 톱니바퀴 → **Plugins...** 에서도 열 수 있습니다.

### 실행 버튼
위쪽의 초록 세모(**Run**)를 누르면 서버가 켜지는 것처럼 아래 **Run** 창에 로그가 나옵니다. 보이기만 하는 기능이라 뉴스나 로그인에는 영향이 없습니다.
`,
    easyExtras: `
위쪽의 초록 세모(**Run**)를 누르면 일하는 것처럼 보이는 글자가 화면 아래에 나오고, 빨간 네모(**Stop**)를 누르면 멈춥니다. 보이기만 하는 기능이라 마음껏 눌러도 됩니다.
`,
    fontSize: '오른쪽 위 톱니바퀴 → **Settings...** → **Font Size**',
    helpMenu: '왼쪽 위 ☰ 를 누르면 메뉴가 나옵니다.',
    // useIdeShortcuts.ts의 단축키가 더 있다
    shortcuts: [
      REVEAL_SHORTCUT,
      { keys: 'Shift+Shift', action: '파일 · 기사 검색 (두 번 누르기)' },
      { keys: 'Cmd+P', action: '파일 · 기사 검색' },
      { keys: 'Cmd+B', action: '왼쪽 창 열기/닫기' },
      { keys: 'Alt+F12', action: '터미널 열기/닫기' },
      { keys: 'Cmd+J', action: '아래쪽 창 열기/닫기' },
      { keys: 'Cmd+Alt+B', action: 'AI Chat 창 열기/닫기' },
      SETTINGS_SHORTCUT,
    ],
  },
}

// 탭 id로 도움말을 찾는다. 도움말 탭이 아니면 undefined.
// 탐색기의 README.md·README-easy.md는 Welcome과 같은 글을 자기 파일 이름으로 보여 준다
export function findWelcomeGuide(
  tabId: string | undefined,
  ideMode: IdeMode,
): WelcomeGuide | undefined {
  const words = SCREEN_WORDS[ideMode]
  // 개발자용. 접속하면 이 도움말이 열린다 (#201, #221)
  const developerGuide: WelcomeGuide = {
    fileName: words.developerFileName,
    toMarkdown: (layout) => toDeveloperGuide(layout, words),
  }
  // 비개발자용. VSCode나 터미널을 모르는 사람이 읽는 글이라 개발 용어를 쓰지 않는다
  const easyGuide: WelcomeGuide = {
    fileName: words.easyFileName,
    toMarkdown: (layout) => toEasyGuide(layout, words),
  }
  switch (tabId) {
    case WELCOME_TAB_ID:
      return developerGuide
    case EASY_WELCOME_TAB_ID:
      return easyGuide
    case README_PATH:
      return { ...developerGuide, fileName: README_PATH }
    case EASY_README_PATH:
      return { ...easyGuide, fileName: EASY_README_PATH }
    default:
      return undefined
  }
}

// 단축키 목록을 마크다운 표의 줄로 바꾼다. 예) | 파일 · 기사 검색 | `⌘P` | `Ctrl+P` |
function toShortcutRows(shortcuts: Shortcut[]): string {
  return shortcuts
    .map(
      ({ keys, action }) =>
        `| ${action} | \`${formatShortcut(keys, 'mac')}\` | \`${formatShortcut(keys, 'windows')}\` |`,
    )
    .join('\n')
}

// 누르면 그 탭(파일 경로 또는 도움말 탭 id)이 열리는 마크다운 링크
function toOpenLink(text: string, tabId: string): string {
  return `[${text}](${OPEN_FILE_LINK_PREFIX}${tabId})`
}

// 'src/news' → 'src/'. 폴더가 프로젝트 맨 위에 있으면(Django의 'news') 프로젝트 이름을 쓴다 → 'teum/'
function toParentFolderName(folderPath: string): string {
  const lastSlashIndex = folderPath.lastIndexOf('/')
  return lastSlashIndex === -1
    ? `${WORKSPACE_NAME}/`
    : folderPath.slice(0, lastSlashIndex + 1)
}

// 'src/techfeed/geeknews/geeknews.tsx'에서 뒤쪽 조각 count개만. 예) 2개 → 'geeknews/geeknews.tsx'
function takeLastSegments(path: string, count: number): string {
  return path.split('/').slice(-count).join('/')
}

// 폴더 구조 표(```tree). 문법은 markdownBlocks.ts의 tree 블록 설명을 본다.
// 카테고리는 백엔드 Category, 회사는 백엔드 출처 slug와 맞춘다
function toFolderTree(layout: WorkspaceLayout): string {
  const newsFile = (baseName: string) => {
    const fileName = layout.toNewsFileName(baseName)
    return toOpenLink(fileName, `${layout.newsFolderPath}/${fileName}`)
  }
  const techBlogFile = (baseName: string) => {
    const fileName = layout.toNewsFileName(baseName)
    return toOpenLink(fileName, `${layout.techBlogFolderPath}/${fileName}`)
  }
  const fileLink = (path: string, segmentCount = 1) =>
    toOpenLink(takeLastSegments(path, segmentCount), path)

  return `\`\`\`tree ${toParentFolderName(layout.newsFolderPath)}
${takeLastSegments(layout.newsFolderPath, 1)}/ | **뉴스**
  ${newsFile('ai')} | AI 소식
  ${newsFile('dev')} | 개발 · 기술
  ${newsFile('security')} | 보안
  ${newsFile('bigtech')} | 빅테크 · 산업
  ${newsFile('startup')} | 스타트업 · 투자
  ${newsFile('etc')} | 기타
  subscription/ | 뉴스 키워드 구독 \`로그인 필요\`
    ${fileLink(layout.keywordFilePath)} | 관심 키워드 고르기
    ${fileLink(layout.subscribedNewsFilePath)} | 구독한 키워드의 뉴스만 모아 보기
${takeLastSegments(layout.techBlogFolderPath, 1)}/ | **기술 블로그** · 회사마다 파일 하나
  ${techBlogFile('toss')} | 토스
  ${techBlogFile('kakao')} | 카카오
  … 외 6개 | 카카오페이 · LY · 뱅크샐러드 · 버즈빌 · 올리브영 · 인프랩
techfeed/ | **테크 피드** · 개발 커뮤니티 글
  ${fileLink(layout.geekNewsFilePath, 2)} | GeekNews 글
  ${fileLink(layout.hackerNewsFilePath, 2)} | Hacker News 글
  subscription/ | 테크 피드 키워드 구독
    ${fileLink(layout.techFeedKeywordsFilePath)} | 관심 키워드 고르기
    ${fileLink(layout.techFeedSubscribedFilePath)} | 구독한 키워드의 글만 모아 보기
\`\`\``
}

// 개발자용 도움말 글. 같은 내용이 저장소 README.md 「이용 방법」에도 있으니 함께 고친다
// (터미널 명령어는 fileCommands.ts·newsCommands.ts와 맞춘다)
function toDeveloperGuide(layout: WorkspaceLayout, words: ScreenWords): string {
  const aiFileName = layout.toNewsFileName('ai')
  const aiFilePath = `${layout.newsFolderPath}/${aiFileName}`
  const aiFileLabel = takeLastSegments(aiFilePath, 2)

  return `# teum 사용 가이드

> ${words.screen}에서 오늘의 개발 소식을 몰래 보는 뉴스 서비스입니다.
> AI에게 일을 맡기고 기다리는 동안 잠깐 리프레시하세요.

개발자가 아니라면 → ${toOpenLink('비개발자용 안내 열기', EASY_WELCOME_TAB_ID)}

## 빠른 시작 — 이것만 알면 됩니다
1. ${words.fileList}에서 뉴스 파일을 엽니다 → ${toOpenLink(`${aiFileLabel} 열기`, aiFilePath)}
2. 에디터에는 진짜 같은 코드만 보입니다. **고장이 아니라 위장 화면입니다.**
3. **뉴스 보기 키를 누르고 있는 동안** 그 자리에 뉴스가 보입니다. 키를 떼면 바로 코드로 돌아갑니다.

| | Mac | Windows |
| --- | --- | --- |
| 뉴스 보기 (누르고 있기) | \`⌥X\` (Option + X) | \`Alt+X\` |

## 폴더 구조 — 어떤 파일에서 무엇을 보나요
파란색 파일 이름을 누르면 그 파일이 바로 열립니다.

${toFolderTree(layout)}

## 단축키와 명령어

### 단축키
Mac의 ⌘(Command)는 Windows의 Ctrl, Mac의 ⌥(Option)는 Windows의 Alt입니다.

| 하는 일 | Mac | Windows |
| --- | --- | --- |
${toShortcutRows(words.shortcuts)}

### 터미널 명령어
터미널을 열고 (\`⌘J\` / \`Ctrl+J\`) 입력합니다.

| 명령어 | 하는 일 |
| --- | --- |
| \`news ls\` | 뉴스 카테고리 목록 |
| \`news ls ai\` | AI 카테고리의 기사 목록 |
| \`news cat 3\` | 3번 기사 보기 |
| \`news grep 엔비디아\` | 전체 기사에서 키워드 검색 |
| \`news bookmark 3\` | 3번 기사 북마크 |
| \`help\` | 전체 명령어 보기 |
${words.developerExtras}
> 이 도움말은 접속할 때마다 열립니다. 닫은 뒤에는 메뉴 **Help → Welcome (도움말)** 에서 다시 볼 수 있습니다.
`
}

// 비개발자용 도움말 글. 같은 내용이 저장소 README-easy.md에도 있으니 함께 고친다
function toEasyGuide(layout: WorkspaceLayout, words: ScreenWords): string {
  const newsLink = (text: string, baseName: string) =>
    toOpenLink(
      text,
      `${layout.newsFolderPath}/${layout.toNewsFileName(baseName)}`,
    )
  const tossFilePath = `${layout.techBlogFolderPath}/${layout.toNewsFileName('toss')}`

  return `# teum 쉬운 안내

> 개발을 몰라도 쓸 수 있습니다. teum은 **개발자의 작업 화면처럼 꾸민 뉴스 사이트**입니다.
> 화면에 보이는 코드는 뉴스를 가려 주는 가림막이라 읽거나 이해하지 않아도 됩니다.

개발자라면 → ${toOpenLink('개발자용 안내 열기', WELCOME_TAB_ID)}

## 뉴스 보는 법 — 3단계
1. 여기를 눌러 뉴스를 엽니다 → ${newsLink('AI 뉴스 열기', 'ai')}
2. 영어 코드가 가득한 화면이 나옵니다. **고장이 아닙니다.** 뉴스가 코드 뒤에 숨어 있습니다.
3. 키보드에서 아래 두 키를 **함께 꾹 누르고 있으면** 뉴스가 보입니다. 손을 떼면 다시 코드로 바뀝니다.

| 내 컴퓨터 | 누를 키 | 키 위치 |
| --- | --- | --- |
| Mac | \`Option\` + \`X\` | Option(⌥)은 스페이스바 왼쪽, Command(⌘) 옆에 있습니다 |
| Windows | \`Alt\` + \`X\` | Alt는 스페이스바 바로 왼쪽에 있습니다 |

> 계속 누르고 있기 힘들면 화면 맨 아래 줄의 **Hold** 글자를 누르세요. **Toggle**로 바뀌고, 이제 키를 한 번 누르면 뉴스가 켜지고 다시 누르면 꺼집니다.

> 기사 전체를 읽으려면 **Toggle**로 뉴스를 켜 둔 다음, Mac은 \`Command(⌘)\`, Windows는 \`Ctrl\`을 누른 채 기사의 인터넷 주소(https://…)를 누르세요. 원문이 새 탭으로 열립니다.

## 무엇을 볼 수 있나요
파란색 글자를 누르면 바로 열립니다. 모두 위의 3단계와 같은 방법으로 봅니다.

| 보고 싶은 것 | 누를 곳 |
| --- | --- |
| 인공지능 소식 | ${newsLink('AI', 'ai')} |
| 개발 · 기술 소식 | ${newsLink('개발 · 기술', 'dev')} |
| 해킹 · 개인정보 등 보안 소식 | ${newsLink('보안', 'security')} |
| 삼성전자 · 네이버 같은 큰 IT 회사 소식 | ${newsLink('빅테크 · 산업', 'bigtech')} |
| 새로 생긴 회사와 투자 소식 | ${newsLink('스타트업 · 투자', 'startup')} |
| 그 밖의 소식 | ${newsLink('기타', 'etc')} |
| 회사 개발팀이 직접 쓴 글 | ${toOpenLink('토스 기술 블로그', tossFilePath)} |
| 개발자들이 모여 이야기하는 글 | ${toOpenLink('GeekNews', layout.geekNewsFilePath)} |

> 화면 왼쪽 목록에서 이름을 ${words.openFromFileList} 똑같이 열립니다. 이름 앞의 \`>\` 표시를 누르면 그 안의 목록이 펼쳐집니다.

## 관심 있는 주제만 모아 보기
로그인하면 "삼성전자", "엔비디아"처럼 관심 있는 단어가 들어간 뉴스만 모아 볼 수 있습니다.

1. ${words.account} 처음이면 **Sign Up**(회원가입)을 누릅니다.
2. ${toOpenLink('단어 고르기', layout.keywordFilePath)}를 엽니다. 고를 수 있는 단어 목록이 바로 보입니다.
3. 원하는 단어가 있는 줄의 **숫자 왼쪽 빈칸**을 누릅니다. **빨간 점**이 생기면 고른 것이고, 다시 누르면 취소됩니다.
4. ${toOpenLink('모아 보기', layout.subscribedNewsFilePath)}를 열고 뉴스 보는 키를 누르면 고른 단어의 뉴스만 보입니다.

## 잠깐 쉬고 싶을 때 — 미니게임
${words.games} 오목, 천년의 대장간, 지뢰찾기는 개발 지식 없이도 할 수 있습니다.
${words.easyExtras}
## 이럴 때는 이렇게 하세요

| 상황 | 방법 |
| --- | --- |
| 키를 눌러도 뉴스가 안 보여요 | 코드 화면을 마우스로 한 번 누른 뒤 다시 해 보세요. 이 안내 화면에서는 뉴스가 나오지 않습니다 |
| 왼쪽 목록이 사라졌어요 | Mac은 \`⌘B\`, Windows는 \`Ctrl+B\`를 누르세요 |
| 글씨가 작아요 | ${words.fontSize}에서 뉴스 글씨를 키웁니다 |
| 코드를 실수로 고쳤어요 | 괜찮습니다. 저장되지 않으니 새로고침하면 원래대로 돌아옵니다 |
| 눌러도 반응이 없는 버튼이 있어요 | 진짜 작업 화면처럼 보이려고 모양만 둔 버튼입니다 |

> 이 안내는 메뉴 **Help → Welcome (비개발자용)** 에서 다시 볼 수 있습니다. ${words.helpMenu}
`
}
