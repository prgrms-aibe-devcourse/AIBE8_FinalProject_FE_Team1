# #221 도움말(Welcome.md)을 접속할 때마다 보여 주고 더 친절하게 고치기

- 이슈: #221 · 담당: Luvys99 · 작성일: 2026-12-23

## 한 줄 요약

접속할 때마다 터미널은 접힌 채 Welcome.md 도움말 탭만 크게 열리고, 도움말에 빠른 시작·왼쪽 아이콘 안내·키워드 구독·미니게임 사용법과 Mac·Windows 단축키가 생겼다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | 새로고침할 때마다 Welcome.md 탭이 열린 채로 시작하고, 아래 터미널은 접혀 있다. 도움말 글씨가 15px에서 17px로 커졌다 |
| 도움말 글 | 맨 위 「빠른 시작」(뉴스 보기 키 Mac ⌥X · Windows Alt+X), 왼쪽 아이콘 줄 표, 「3. 키워드 구독」, 「6. 미니게임 — Extensions」를 새로 썼다 |
| 도움말 글 | 채팅·친구·커뮤니티는 아직 없는 기능이라 「7. … — 준비 중」에 (예정)으로 모았다. 없는 게임 "디펜스"를 지우고 실제 게임 5개를 적었다 |
| 도움말 글 | 단축키 표를 Mac·Windows 두 칸으로 바꾸고, 남아 있던 뉴스 보기 키 `Z`를 Alt+X로 고쳤다 (#214) |
| 바뀐 것 | `useEditorTabs` — 브라우저에 저장하던 `hasSeenWelcome`을 지우고, 늘 Welcome 탭으로 시작한다 |
| 바뀐 것 | `useWorkbenchLayout` — 터미널(패널) 처음 값을 `false`로 바꿨다. 오른쪽 AI agent 창처럼 처음에 닫혀 있다 |
| 바뀐 것 | `welcomeGuide.ts` — `SHORTCUTS` 목록과 `toShortcutRows()`로 단축키 표를 만든다 |
| 문서 | `README.md`의 "처음 접속하면"을 "접속할 때마다"로 바꿨다 |

## 흐름

```
사용자: 사이트에 접속하거나 새로고침
 → useEditorTabs (훅): 열린 탭 [WELCOME_TAB_ID], 보고 있는 탭 WELCOME_TAB_ID로 시작
 → useWorkbenchLayout (훅): 터미널은 접힌 채 시작 (⌘J / Ctrl+J로 연다)
 → EditorArea: 보고 있는 탭이 Welcome이면 WelcomePage를 그린다
 → WelcomePage: getWelcomeGuide(layout, shortcut)로 마크다운 글을 만든다
     - 파일 경로는 지금 폴더 구조 테마(layout)를 따른다
     - 본문 단축키는 지금 OS 모양, 뉴스 보기 키와 단축키 표는 Mac·Windows를 함께 적는다
 → MarkdownPreview: 제목·목록·표로 그린다. 표 안의 파일 링크를 누르면 그 파일 탭이 열린다
사용자가 Welcome 탭을 닫으면 → 메뉴 Help → Welcome (도움말)로 다시 연다
```

## 핵심 컴포넌트·함수

### `useEditorTabs()`의 처음 상태

- 하는 일: 열린 탭과 보고 있는 탭을 Welcome 탭으로 시작한다.
- 왜: 실제로 써 본 개발자가 사용법을 헷갈려했다. 처음 한 번만 보여 주면 다시 온 사람은 도움말이 있는지도 모른다. VSCode도 실행할 때마다 Welcome 탭을 연다.

```ts
const [openTabIds, setOpenTabIds] = useState<string[]>([WELCOME_TAB_ID])
const [activeTabId, setActiveTabId] = useState<string | undefined>(
  WELCOME_TAB_ID,
)
```

### `toShortcutRows()`

- 하는 일: `SHORTCUTS`에 적은 단축키 하나를 Mac·Windows 두 모양으로 바꿔 표의 줄로 만든다.
- 왜: 화면 OS 모양은 설정에서 바꿀 수 있어서, 지금 모양으로만 적으면 다른 OS 사용자가 자기 키를 알 수 없다. 키는 한 번만 적고 `formatShortcut`으로 바꿔서 두 칸이 서로 어긋나지 않는다.

```ts
SHORTCUTS.map(
  ({ keys, action }) =>
    `| ${action} | \`${formatShortcut(keys, 'mac')}\` | \`${formatShortcut(keys, 'windows')}\` |`,
).join('\n')
```

## 한계·다음 이슈

- 브라우저에서 화면을 직접 보지 못했다 (터미널이 접혀 시작하는지 포함). 도움말 글은 `getWelcomeGuide`를 실행해 출력하고, `parseMarkdown`이 표·목록을 모두 읽는지만 확인했다.
- 「7. 채팅 · 친구 · 커뮤니티」는 각 도메인 README의 계획을 옮긴 것이다. 기능을 만드는 이슈에서 (예정)을 지우고 실제 사용법(친구 코드 확인 위치, 글쓰기 방법 등)을 채운다.
- 테크 피드 구독은 지금 샘플 데이터라 로그인 없이 된다. 그래서 "로그인 필요"는 뉴스 구독에만 적었다.
- Extensions 검색창과 `⇧⌘X` 단축키는 동작하지 않아서 도움말에 사용법으로 적지 않았다.
