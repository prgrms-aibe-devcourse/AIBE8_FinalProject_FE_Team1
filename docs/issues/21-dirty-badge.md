# #21 저장하지 않은 파일 수를 탐색기 배지로 보여주기

- 이슈: #21 · 담당: 영서 · 작성일: 2026-12-04

## 한 줄 요약

파일을 고치면 탭에 ●, 탐색기 아이콘에 저장 안 한 파일 수가 뜨고, ⌘S로 저장하면 사라진다. 저장하지 않고 탭을 닫으면 고친 내용을 버린다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | 탭의 ●(가리키면 X), 액티비티 바 탐색기 아이콘의 숫자 배지 |
| 새 훅·함수 | `useDirtyFiles` — 파일별 마지막 저장본과 "저장 안 됨" 파일 목록(`dirtyPaths`) |
| 새 훅·함수 | `editorModels.ts` — `restoreFileContent()`(저장본으로 되돌리기), `moveFileContents()`(이름 바꿀 때 내용 옮기기) |
| 바뀐 것 | `NewsEditor` — 내용이 바뀔 때 `onContentChange`, ⌘S에 `onSave`, `keepCurrentModel` |
| 바뀐 것 | `ActivityBar` — `dirtyFileCount`를 받아 탐색기에만 배지. 고정돼 있던 확장·톱니바퀴 배지 제거 |
| 바뀐 것 | `useWorkbenchLayout` — ⌘S의 브라우저 "페이지 저장" 창 막기 |
| 바뀐 것 | `Workbench` — 탭 닫기(`closeEditorTab`)·이름 바꾸기·삭제 때 저장 기록도 맞춤 |

- VSCode의 DirtyFilesIndicator(`src/vs/workbench/contrib/files/common/dirtyFilesIndicator.ts`)를 따라 했다.
- dirty: "저장 안 됨". 마지막으로 저장한 내용과 지금 내용이 다른 상태.

## 흐름

```
사용자: 에디터에 입력
 → NewsEditor: onDidChangeModelContent → onContentChange(path, 지금 내용)
 → useDirtyFiles.changeContent(): 저장본과 다르면 dirtyPaths에 추가, 같아지면 빼기
 → 화면: 탭 ●, ActivityBar 배지 = dirtyPaths.size   (0이면 배지 없음)

사용자: ⌘S
 → NewsEditor addCommand(⌘S) → onSave(path, 내용) → useDirtyFiles.saveFile()
 → 화면: ● 와 배지 사라짐

사용자: 저장 안 한 탭의 X
 → Workbench.closeEditorTab()
      restoreFileContent(path, 저장본) → discardChanges(path) → editorTabs.closeTab()
 → 다시 열면 마지막 저장본이 보임   (한 번도 저장 안 했으면 빈 파일)
```

## 핵심 컴포넌트·함수

### `useDirtyFiles()`

- 하는 일: 경로별 저장본(`savedContentByPath`)과 저장 안 한 경로(`dirtyPaths`)를 들고, 내용이 바뀔 때마다 저장본과 비교한다.
- 왜 비교하나: 고쳤다가 원래대로 되돌리면 VSCode처럼 ●가 사라져야 한다. "한 번이라도 고쳤나"로는 알 수 없다.

```ts
const isDirty = content !== getSavedContent(path)
if (isDirty === dirtyPaths.has(path)) {
  return // 상태가 그대로면 다시 그리지 않는다
}
```

### `keepCurrentModel` (`NewsEditor`)

- 하는 일: 탭을 모두 닫아 에디터가 사라져도 Monaco 모델(파일 내용)을 지우지 않는다.
- 왜: `@monaco-editor/react`는 `path` 하나에 모델 하나를 만들고, 기본값이면 에디터가 사라질 때 모델을 지워 만든 파일 내용이 날아간다.

### `moveFileContents(path, newPath)` (`editorModels.ts`)

- 하는 일: 이름을 바꾸면 옛 경로 모델의 내용·언어로 새 경로 모델을 만들고 옛 모델은 지운다(폴더면 안의 파일까지).
- 왜: 모델은 경로로 찾아서, 경로만 바꾸면 새 경로에 빈 파일이 열린다.

```ts
const oldPrefix = monaco.Uri.parse(path).toString(true) // 한글 경로가 %EC...로 바뀌지 않게
monaco.editor.createModel(model.getValue(), model.getLanguageId(), monaco.Uri.parse(movedPath))
model.dispose()
```

## 헷갈리기 쉬운 것

- **Monaco 모델**: 에디터 화면과 따로 있는 "파일 내용" 객체. 에디터는 모델을 보여주기만 한다.
- **`latestRef`**: Monaco 이벤트는 처음 띄울 때 한 번만 등록한다. 탭을 바꿔도 지금 경로·콜백을 쓰도록 ref에 최신 값을 넣어 둔다.
- **⌘S를 두 군데서 다룬다**: 에디터 안은 Monaco `addCommand`가 저장, 바깥은 `useWorkbenchLayout`이 브라우저 저장 창만 막는다.

## 한계·다음 이슈

- VSCode는 저장 안 한 탭을 닫을 때 물어보지만, 지금은 묻지 않고 버린다.
- 저장은 브라우저 메모리에만 한다. 새로고침하면 사라진다.
