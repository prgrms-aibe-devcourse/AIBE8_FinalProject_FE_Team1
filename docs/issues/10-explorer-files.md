# #10 탐색기에서 파일·폴더 만들기와 우클릭 메뉴

- 이슈: #10 · 담당: 영서 · 작성일: 2026-12-04

## 한 줄 요약

탐색기에서 새 파일·새 폴더를 만들고, VSCode 모양 우클릭 메뉴로 경로 복사·이름 바꾸기·삭제를 할 수 있다. 만든 파일은 에디터에서 입력할 수 있다(서버 저장은 안 함).

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | 탐색기 헤더의 새 파일·새 폴더 버튼, 트리 안 이름 입력칸, 우클릭 메뉴 |
| 새 컴포넌트 | `ContextMenu` — 브라우저 기본 메뉴 대신 보이는 VSCode 모양 메뉴 |
| 새 훅·함수 | `useExplorerTree` — 파일·폴더 목록 상태와 만들기·이름 바꾸기·삭제 |
| 바뀐 것 | `ExplorerView` — 이름 입력칸(`NameInput`), 우클릭 메뉴 항목(`toContextMenuItems`) |
| 바뀐 것 | `useEditorTabs` — 탭 id를 파일 경로로 바꿈. `renameTabsOf`·`closeTabsOf` 추가 |
| 바뀐 것 | `Workbench` — 탐색기 변경을 열린 탭에도 반영 |
| 바뀐 것 | `NewsEditor` — JSON·CSS·HTML용 Monaco 작업자(worker) 연결 |

- 파일 위치: `frontend/src/vscode/` (#28에서 `components/workbench/`에서 옮김), `newsFiles.ts`는 `domains/news/`

## 흐름

```
사용자: 새 파일 버튼 또는 우클릭 → New File...
 → ExplorerView.startCreate(): 선택한 게 폴더면 그 안, 파일이면 같은 폴더, 없으면 맨 위
 → 트리 안에 NameInput이 뜸 → Enter·포커스 이동은 확정, Esc는 취소
 → Workbench.createExplorerNode()
 → useExplorerTree.createNode()   (이름이 비었거나 '/'가 있거나 같은 이름이 있으면 만들지 않음)
 → 파일이면 editorTabs.openTab(경로) → 빈 에디터가 열려 입력 가능

사용자: 우클릭 → Rename... / Delete
 → useExplorerTree.renameNode() / deleteNode()   (뉴스 폴더·뉴스 파일이면 메뉴가 회색, 실행해도 거부)
 → Workbench가 열린 탭 경로를 바꾸거나(renameTabsOf) 탭을 닫음(closeTabsOf)
```

- Monaco(VSCode의 에디터를 웹에서 쓰게 만든 라이브러리) 작업자: 언어마다 자동 완성·검사를 따로 돌리는 백그라운드 스레드.

## 핵심 컴포넌트·함수

### `useExplorerTree(categories)`

- 하는 일: 뉴스 파일 목록과 화면에서 만든 파일 목록(`createdNodes`)을 합쳐 트리를 만든다. 노드는 경로(`path`)로 구분하고, 부모는 경로의 마지막 `/` 앞부분으로 찾는다.
- 왜 두 목록을 나누나: 뉴스는 받아 온 데이터로 매번 만들고, 내가 만든 파일만 상태로 둔다. 뉴스가 늦게 와도 만든 파일이 사라지지 않는다. (#25에서 `categories`를 인자로 받게 바뀜)

```ts
const [createdNodes, setCreatedNodes] = useState<ExplorerNode[]>([])
const newsNodes = [NEWS_FOLDER_NODE, ...categories.map(toNewsNode)]
const nodes = [...newsNodes, ...createdNodes]
```

### `renameNode()` / `deleteNode()`

- 하는 일: 폴더 이름을 바꾸면 안에 든 파일 경로 앞부분도 같이 바꾸고, 폴더를 지우면 안의 파일도 지운다. `isProtected()`면 거부한다.
- 왜 경로를 id로 쓰나: 탭 id도 파일 경로라서, 이름을 바꾸면 같은 규칙(`isInside`)으로 열린 탭까지 따라 바꿀 수 있다.

```ts
if (isInside(node.path, path)) {
  return { ...node, path: newPath + node.path.slice(path.length) }
}
```

### `NameInput`

- 하는 일: 트리 안에 뜨는 이름 입력칸. Enter·포커스 이동은 확정, Esc는 취소.
- 왜 `isFinishedRef`가 있나: Enter로 확정하면 입력칸이 사라지면서 blur가 한 번 더 와서 두 번 만들어진다. 한 번만 처리하게 막는다.

## 헷갈리기 쉬운 것

- **`ROOT_PATH = ''`**: 맨 위 폴더의 경로. `src/사회.mjs`의 부모는 `src`, `src`의 부모는 `''`.
- **`WELCOME_TAB_ID = 'welcome://'`**: 파일 이름에 `/`를 못 쓰니 어떤 파일 경로와도 겹치지 않는다.
- **Copy Path**는 `~/news/` + 상대 경로를 복사한다. 실제 디스크 경로가 아니다.

## 한계·다음 이슈

- 만든 파일·폴더는 새로고침하면 사라진다(서버 저장 없음).
- 새로고침(Refresh Explorer) 버튼은 모양만 있다.
- 지울 때 확인 창을 띄우지 않는다.
- 저장 표시(●)와 탭 닫을 때 되돌리기는 #21에서 추가.
