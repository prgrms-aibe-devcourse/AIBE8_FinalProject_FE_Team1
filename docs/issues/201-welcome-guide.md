# #201 Welcome 탭을 사이트 사용 가이드(도움말)로 바꾸기

- 이슈: #201 · 담당: (작성자가 채우기) · 작성일: 2026-12-22

## 한 줄 요약

처음 접속하면 에디터에 `Welcome.md` 사용 가이드가 마크다운 미리보기 모양(큰 제목·목록·표)으로 열리고, 다시 보려면 메뉴 Help → Welcome (도움말)을 누른다. 오른쪽 AI agent 창은 처음에 닫혀 있다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | Welcome 탭의 Start·Recent·Get Started를 지우고 사용 가이드로 바꿨다. 탭 이름은 `Welcome.md`(마크다운 아이콘) |
| 새 컴포넌트 | `MarkdownPreview` — 마크다운 글을 VSCode 미리보기처럼 그린다. `open:경로` 링크는 그 파일을 에디터 탭으로 연다 |
| 새 함수 | `parseMarkdown` / `parseInline` (`markdownBlocks.ts`) — 글을 제목·문단·인용·목록·표 블록과 굵게·코드·링크 조각으로 나눈다 |
| 새 함수 | `getWelcomeGuide` (`welcomeGuide.ts`) — 도움말 글. 경로는 폴더 구조 테마, 단축키는 OS 모양을 따른다 |
| 바뀐 것 | `useEditorTabs` — 처음 온 브라우저에서만 Welcome 탭을 열고 시작한다 (`teum.hasSeenWelcome` 저장) |
| 바뀐 것 | `useWorkbenchLayout` — AI agent 창(보조 사이드바) 기본값을 닫힘으로 |
| 바뀐 것 | `appMenus` — Help 메뉴 이름을 `Welcome (도움말)`으로 |
| 문서 | README 맨 위에 「이용 방법」 |

## 흐름

```
사용자: 사이트 처음 접속
 → useEditorTabs: localStorage teum.hasSeenWelcome 읽기
     없으면(처음) → 열린 탭 [Welcome] 으로 시작 → 화면이 그려진 뒤 true 저장
     true면(다시 옴) → 빈 에디터로 시작
 → EditorArea: 보고 있는 탭이 Welcome이면 WelcomePage
 → WelcomePage: getWelcomeGuide(layout, shortcut)로 글을 만들어 MarkdownPreview에 넘김
 → 화면: 큰 제목·표로 된 사용 가이드

사용자: 가이드 안 「src/news/ai.tsx 열기」 클릭
 → MarkdownPreview: href가 open:으로 시작 → onOpenFile(경로) → 그 파일 탭이 열림

사용자: 메뉴 Help → Welcome (도움말)
 → Workbench onOpenWelcome → editorTabs.openTab(WELCOME_TAB_ID) → 가이드 탭이 다시 열림
```

## 핵심 컴포넌트·함수

### `MarkdownPreview` + `parseMarkdown()`

- 하는 일: 마크다운 글을 블록으로 나누고, 블록마다 h1·p·ul·table 같은 HTML 요소로 그린다.
- 왜: 이용약관처럼 Monaco에 원문을 띄우면 `#`, `|` 기호가 그대로 보여서 "크게 잘 보이는 설명서"가 안 된다. 라이브러리(react-markdown)를 넣는 대신 도움말이 쓰는 문법만 직접 해석했다. `dangerouslySetInnerHTML`(HTML 글을 그대로 넣는 React 기능)을 쓰지 않아 글에 HTML이 섞여도 실행되지 않는다.

```tsx
case 'heading': {
  const HeadingTag = `h${block.level}` as const
  return <HeadingTag>{inline(block.text)}</HeadingTag>
}
```

### `getWelcomeGuide(layout, shortcut)`

- 하는 일: 도움말 글을 템플릿 문자열로 만든다. 파일 경로(`src/news/ai.tsx`)와 단축키(`⌘P` / `Ctrl+P`)를 지금 설정에 맞춰 넣는다.
- 왜: 폴더 구조 테마를 Spring으로 바꾸면 뉴스 파일 경로가 달라지므로, 경로를 글에 고정하지 않고 `workspaceLayout`에서 받는다.

```ts
const aiFilePath = `${newsFolder}/${layout.toNewsFileName('ai')}`
return `...
1. 왼쪽 **탐색기**에서 파일을 엽니다 → [${aiFilePath} 열기](${OPEN_FILE_LINK_PREFIX}${aiFilePath})`
```

### `useEditorTabs()`의 첫 접속 판단

- 하는 일: 저장된 `hasSeenWelcome`이 없을 때만 Welcome 탭이 열린 채로 시작하고, 화면이 그려지면 true로 저장한다.
- 왜: 이슈에서 "맨 처음 접속할 때만" 열기로 정했다. 다시 보는 길은 Help 메뉴로 남긴다.

```ts
const [openTabIds, setOpenTabIds] = useState<string[]>(() =>
  hasSeenWelcome ? [] : [WELCOME_TAB_ID],
)
useEffect(() => { setHasSeenWelcome(true) }, [setHasSeenWelcome])
```

## 다른 사람이 쓰는 법

- 도움말 내용을 바꾸려면 `src/vscode/welcomeGuide.ts`의 글만 고친다. 터미널 명령어를 추가·삭제하면 이 글의 「4. 터미널 명령어」 표도 같이 고친다.
- `MarkdownPreview`가 아는 문법: `# ## ###` 제목, `-`·`1.` 목록, `>` 인용, `| |` 표, `**굵게**`, `` `코드` ``, `[글자](주소)`. 코드 블록(```)과 목록 안 목록은 아직 모른다.
- 에디터 안 파일을 여는 링크는 주소를 `open:` + 파일 경로로 쓴다. 그 밖의 주소는 새 탭으로 열린다.

## 헷갈리기 쉬운 것

- `useState(() => ...)`: 괄호 안 함수는 처음 그릴 때 한 번만 실행된다. 저장된 값을 보고 처음 탭 목록을 정할 때 쓴다.
- 처음 접속을 다시 보고 싶으면 브라우저 개발자 도구에서 `localStorage.removeItem('teum.hasSeenWelcome')` 후 새로고침한다.

## 한계·다음 이슈

- 기사 본문 보기는 아직 없다. 가이드와 README에 "(예정)"으로만 적었다. 크롤링 기능이 생기면 문구를 바꾼다.
- 이용약관·개인정보처리방침 탭은 여전히 원문으로 보인다. `MarkdownPreview`로 바꿀지는 따로 정한다.
- README 「화면 기능」 표에 적힌 `news sub` · `news unsub` 명령어는 지금 코드(`newsCommands.ts`)에 없다. 이 이슈에서는 고치지 않았다.

