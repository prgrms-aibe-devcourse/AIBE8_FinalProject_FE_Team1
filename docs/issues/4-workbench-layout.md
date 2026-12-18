# #4 VSCode 모양 기본 화면 만들기

- 이슈: #4 · 담당: 영서 · 작성일: 2026-12-04

## 한 줄 요약

최신 VSCode(Dark Modern)와 같은 화면 틀을 만들고, 탐색기에서 카테고리 파일을 누르면 탭이 열려 샘플 기사가 Monaco 에디터에 코드처럼(읽기 전용) 보인다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | 타이틀 바(가운데 검색창, 레이아웃 버튼 4개), 액티비티 바, 탐색기, 에디터 탭·경로(breadcrumbs), 패널(터미널 자리), AI agent 창(Codex·Claude Code 탭), 상태바 |
| 새 컴포넌트 | `Workbench` — 화면 전체 배치. 영역별 열림 상태와 열린 탭을 여기서 나눠 준다 |
| 새 컴포넌트 | `NewsEditor` — Monaco Editor를 감싸는 유일한 컴포넌트 |
| 새 훅 | `useWorkbenchLayout` — 사이드바·패널·AI 창 열고 닫기 + 단축키 |
| 새 훅 | `useEditorTabs` — 열린 탭 목록과 지금 보는 탭 |
| 색상 | `styles/theme.css` — Dark Modern 색을 VSCode 테마 키 이름의 CSS 변수로 |
| 설치 | `monaco-editor`, `@monaco-editor/react`, `@vscode/codicons`(VSCode 아이콘 글꼴) |

- Monaco(VSCode의 에디터를 웹에서 쓰게 만든 라이브러리)
- 파일 위치는 지금 기준이다. 처음에는 `components/workbench/`에 있었고 `vscode/`로 옮겼다 (#28에서 바뀜).

## 흐름

### 파일 열기

```
사용자: 탐색기에서 사회.mjs 클릭
 → ExplorerView: onOpenFile(path)                 path = "src/사회.mjs" (#10에서 바뀜, 처음엔 파일 이름)
 → useEditorTabs.openTab(path): 없으면 탭 목록에 추가하고 그 탭을 보는 탭으로
 → EditorArea → FileEditor
      findNewsCategory(newsCategories, path)       (뉴스 파일이 아니면 빈 파일)
      toNewsFileContent(category): 기사 → 코드 문자열 (형식은 #9에서 바뀜)
 → NewsEditor: Monaco에 읽기 전용으로 표시
 → 커서 이동 → onCursorChange → StatusBar "Ln 3, Col 5"
```

- 뉴스 데이터: 처음엔 `sampleNews`를 바로 import했다. 지금은 `useNewsCategories` 훅 → `api/news.ts`의 `getNewsCategories()`로 받는다 (#25에서 바뀜). 아직 샘플 데이터를 돌려준다.
- 탭을 모두 닫으면 `EmptyEditor`(단축키 안내), 처음에는 `WelcomePage` 탭이 열려 있다.

### 영역 열고 닫기

```
사용자: 타이틀 바 레이아웃 버튼 / ⌘B / ⌘J / ⌥⌘B
 → useWorkbenchLayout: isSideBarVisible / isPanelVisible / isSecondarySideBarVisible 뒤집기
 → Workbench: {layout.isPanelVisible && <Panel />} 처럼 true인 영역만 그림
```

- 액티비티 바에서 이미 보고 있는 아이콘을 다시 누르면 사이드바가 닫힌다 (VSCode와 같음).

## 핵심 컴포넌트·함수

### `useWorkbenchLayout()`

- 하는 일: 세 영역의 열림 상태와 VSCode 단축키(⌘B 사이드바, ⌘J 패널, ⌥⌘B AI 창)를 한곳에서 관리한다.
- 왜 `event.code`: Option(⌥) 키를 같이 누르면 `event.key`가 특수문자로 바뀌어서, 키 위치인 `event.code`로 비교한다 (주석).

```ts
if (event.code === 'KeyB' && event.altKey) {
  event.preventDefault()
  setIsSecondarySideBarVisible((isVisible) => !isVisible)
  return
}
```

### `useEditorTabs()`

- 하는 일: 탭 열기(이미 열려 있으면 그 탭으로 이동만), 닫기, 고르기.
- 보고 있던 탭을 닫으면 오른쪽 탭, 없으면 왼쪽 탭을 보여준다.

```ts
const nextIndex = Math.min(closedIndex, remainingTabIds.length - 1)
setActiveTabId(remainingTabIds[nextIndex])
```

### `NewsEditor`

- 하는 일: Monaco를 띄우고, 커서 위치를 상태바로 올려 준다.
- 왜 설치한 패키지: CDN(다른 서버에서 파일을 받아 오는 방식) 대신 `monaco-editor` 패키지를 쓴다. 회사망·오프라인에서도 뜨게 (이슈·주석).
- 왜 오류 밑줄을 끔: 기사 파일은 코드처럼 보이기만 하면 되므로 타입 오류 표시가 필요 없다 (주석).

```ts
self.MonacoEnvironment = {
  getWorker(_workerId, label) { /* 언어별 작업자(worker)를 설치한 패키지에서 만든다 */ },
}
loader.config({ monaco })
```

### `styles/theme.css`

- 하는 일: `--vscode-activityBar-background`처럼 VSCode 테마 파일의 색 키 이름 그대로 CSS 변수를 만든다.
- 왜: 색상 테마를 추가할 때 이 값들만 바꾸면 된다 (파일 주석).

## 다른 사람이 쓰는 법

- 색은 직접 적지 말고 `var(--vscode-...)` 변수를 쓴다.
- Monaco는 `NewsEditor`(와 `editorModels.ts`)에서만 import한다 (CLEAN_CODE.md 6. 외부 코드와의 경계).
- `vscode/`는 모든 도메인이 같이 쓰는 화면이라 고칠 때는 PR에 이유를 적고 팀장 리뷰를 받는다 (CONVENTION.md).

## 헷갈리기 쉬운 것

- **`setX((isVisible) => !isVisible)`**: 이전 값을 받아 뒤집는 방식. 단축키 함수는 처음 한 번만 등록되므로(`useEffect(..., [])`) 바깥 변수 대신 이전 값을 받아야 최신 상태로 뒤집힌다.
- **`activeTabId`가 `undefined`**: 탭을 모두 닫은 상태다. 이때 `EmptyEditor`가 보인다.

## 한계·다음 이슈

- 실제 기능 없이 보이기만 하는 버튼이 많다 (검색창, 액티비티 바의 검색·Git 등, AI 창 입력).
- VSCode·Claude 로고는 상표라 일반 아이콘으로 대신했다 (PR). 이후 아이콘은 #11에서 다시 만듦.
- 이슈 완료 조건의 「실제 VSCode와 나란히 놓은 스크린샷」은 PR 본문에서 찾지 못했다: (작성자가 채우기)
- 다음: #8 코드 색상을 VSCode와 같게 → #9 기사 파일 형식
