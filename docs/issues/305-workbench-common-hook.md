# #305 Workbench의 상태와 동작을 공통 훅으로 옮기기

- 이슈: #305 · 담당: 태민 · 작성일: 2026-12-29

## 한 줄 요약

`Workbench.tsx`에 모여 있던 상태와 동작을 `useWorkbench` 훅으로 옮겨서, `Workbench`는 받은 값으로 화면만 그린다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 새 훅 | `useWorkbench`: 열린 탭, 뉴스, 구독, 로그인, 설정, 모달, 알림, 메뉴의 상태와 동작 |
| 새 훅 | `useExplorerView`(파일 트리), `useFileEditor`(파일 탭에 보일 내용과 구독 점), `useNewsSearch`(뉴스 검색), `useQuickInputStep`(로그인 입력 단계) |
| 새 컴포넌트 | `MyPageContent`, `SettingItemList`, `AgentChat`, `FilePopovers`, `NameInput`, `FontSizeInput`, `HighlightedText`: 큰 컴포넌트에서 떼어 낸 조각 |
| 새 목록 | `settingItems`, `myPageSections`, `agentTabs`, `gameLogos`, `accountMenu`: 메뉴와 설정 항목 |
| 바뀐 화면 1 | 뉴스의 ‘ ’ 따옴표에 노란 네모가 생기지 않는다 (`NewsEditor`) |
| 바뀐 화면 2 | 맥 창 버튼에 마우스를 올리면 기호가 보인다 (`MacWindowButtons`) |

위의 두 가지 말고는 화면과 동작이 전과 같다.

## 흐름

```
App
 → useWorkbench(): 상태와 동작을 한 번 만든다
 → Workbench (workbench를 props로 받음): 화면을 배치한다
    → ExplorerView      → useExplorerView(workbench): 폴더 펼치기, 새 파일, 이름 바꾸기
    → EditorArea        → useFileEditor(workbench, 경로): 위장 코드를 보일지 기사를 보일지
    → SecondarySideBar  → useChatRooms: 1:1 대화방 목록 (탭 옆 배지)
                        → AgentChat: Codex 또는 Claude Code 대화. 대화방 목록은 위에서 받은 것을 쓴다

사용자: 왼쪽 막대의 Containers 아이콘을 누름
 → ActivityBar
 → useWorkbench의 selectSideBarView('containers'): ① 사이드바를 연다 ② 자유게시판 탭을 연다
 → 화면: 사이드바와 게시판 탭이 보임     (다시 눌러 사이드바를 닫을 때는 탭을 그대로 둠)
```

## 핵심 컴포넌트·함수

### `useWorkbench()`

- 하는 일: 화면 전체의 상태와 동작을 만들어 객체 하나로 돌려준다. `App`이 한 번만 부른다.
- 왜: 다른 모양의 화면이 같은 상태와 동작을 쓰려면, 화면을 그리는 코드와 떨어져 있어야 한다.

```tsx
function App() {
  const workbench = useWorkbench()
  return <Workbench workbench={workbench} />
}
```

### `menuActions` (`useWorkbench`가 돌려주는 값)

- 하는 일: File부터 Help까지 메뉴 항목을 눌렀을 때 할 일을 모은 객체. `TitleBar`가 받아 메뉴에 연결한다.
- 왜: `File → Save`처럼 에디터, 터미널, 탐색기에 일을 시키는 메뉴가 있다. 세 컴포넌트가 화면에 나타나면 `editorHandleRef`, `panelHandleRef`, `explorerHandleRef`에 손잡이(부를 수 있는 함수 묶음)를 넣어 두고, 메뉴는 그 손잡이를 부른다.

```ts
onSave: () => runInEditor((editor) => editor.save()),
```

### `useFileEditor(workbench, path)`

- 하는 일: 파일 탭 하나에 보일 내용, 읽기 전용인지, 구독 점, 기사 창을 정한다.
- 왜: `EditorArea`가 그리는 일과 내용을 정하는 일을 같이 하고 있어서 나눴다.

### `NewsEditor`의 `unicodeHighlight`

- 하는 일: Monaco(에디터 라이브러리)가 영어와 헷갈리는 글자에 노란 네모를 치는 기능을 끈다.
- 왜: 영어 코드에 섞인 비슷한 글자를 찾는 기능이라 한글 기사에는 맞지 않다. 브라우저 언어가 영어일 때 네모가 보였다.

```tsx
unicodeHighlight: {
  ambiguousCharacters: false,
  invisibleCharacters: false,
  nonBasicASCII: false,
},
```

### `MacWindowButtons`

- 하는 일: 빨강, 노랑, 초록 창 버튼을 그린다. 마우스를 올리면 세 기호가 같이 나온다. 보이기만 하고 눌러도 아무 일이 없다.
- 왜: 진짜 맥 창 버튼처럼 보이게 하려고.

## 다른 사람이 쓰는 법

- 화면 전체가 함께 쓰는 상태나 동작은 `Workbench.tsx`가 아니라 `useWorkbench.ts`에 넣고 `return`에 더한다.
- 그 값이 필요한 컴포넌트는 `workbench`를 props로 받는다. 타입은 `WorkbenchState`다.
- `useWorkbench()`를 다른 컴포넌트에서 또 부르지 않는다. 부를 때마다 상태가 새로 생겨서 서로 다른 값을 보게 된다.
- `AgentChat`을 쓰는 창은 `useChatRooms`를 한 번 불러 `chatRooms`로 넘긴다. 배지와 대화 목록이 같은 값을 보고, 목록을 두 번 받지 않는다.
- 메뉴에 새 동작을 더할 때는 `appMenus.ts`의 `AppMenuActions`에 이름을 넣고, `useWorkbench.ts`의 `menuActions`에 할 일을 적는다.
- 설정 항목은 `settingItems.tsx`에, 마이페이지 내용은 `MyPageContent.tsx`에 더한다.

## 헷갈리기 쉬운 것

- `useImperativeHandle`: 부모가 자식 컴포넌트의 함수를 부를 수 있게 ref에 넣어 주는 React 훅. `ExplorerView`가 `startNewFile`을 넣어 준다.
- `type WorkbenchState = ReturnType<typeof useWorkbench>`: 훅이 돌려주는 값의 모양을 그대로 타입으로 쓴다. 훅의 `return`에 값을 더하면 타입도 따라 바뀐다.

## 한계·다음 이슈

- 이 훅을 같이 쓰는 IntelliJ 모양 화면은 #245에서 넣는다.
