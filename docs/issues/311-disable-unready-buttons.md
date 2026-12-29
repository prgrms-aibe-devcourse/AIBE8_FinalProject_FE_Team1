# #311 동작이 없던 버튼과 메뉴를 실제로 동작하게 하기

- 이슈: #311 · 담당: Luvys99 · 작성일: 2026-12-29

## 한 줄 요약

눌러도 반응이 없던 버튼과 메뉴가 실제로 동작한다. 이 서비스에서 할 수 없는 것은 메뉴에서 뺐고, 곧 만들 채팅창 버튼만 "개발 중"으로 막았다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 메뉴 | File(새 파일·새 창·저장·닫기), Edit, Selection, View, Go, Terminal, About을 연결한다 |
| 제목 줄 | 뒤로·앞으로 버튼, Customize Layout 메뉴 |
| 탭 줄 | 점 세 개 메뉴에 Close Others, Close All |
| 터미널 | 여러 개 열기, 하나씩 끝내기, 크게 보기 |
| 사이드바 | 탐색기 새로고침, Outline·Timeline 펼치기, Extensions 검색, Source Control과 Run and Debug 버튼 |
| 뺀 것 | New Text File, Open Folder, Save As, Split Editor·Terminal, Run Task, Search의 Replace 칸, 패널의 점 세 개 버튼, 후원하기 |
| 막은 것 | 채팅창의 New Chat, Show Chats, More Actions와 Codex 점 세 개 메뉴의 빈 항목 |
| 새 파일 | `tabHistory.ts` — 보았던 탭의 순서를 계산한다 |

## 흐름

```
Edit → Undo
 → Workbench.runInEditor
    에디터가 있으면 → EditorHandle.runCommand('undo')
    없으면(도움말·게임 탭) → "There is no active text editor." 알림

뒤로 버튼
 → useEditorTabs.goBack
 → findHistoryIndex가 닫힌 탭을 건너뛰고 앞서 본 탭을 찾는다
 → 갈 곳이 없으면 버튼이 꺼져 있다
```

## 핵심 컴포넌트·함수

### `NewsEditor`의 `EditorHandle`

- 하는 일: 메뉴가 에디터에 명령을 시키는 손잡이
- 왜: Monaco는 `NewsEditor` 안에서만 쓴다. 메뉴는 명령 이름만 넘긴다

```tsx
editor.focus()
editor.trigger('menu', commandId, null)
```

### `findHistoryIndex`

- 하는 일: 뒤로·앞으로 갈 탭의 자리를 찾는다
- 왜: 이미 닫은 탭으로 돌아가면 안 된다

### `Workbench`의 `isPanelMaximized`

- 하는 일: 터미널을 크게 볼지 정한다. 에디터는 지우지 않고 숨긴다
- 왜: 지우면 쓰던 글이 사라진다. 다른 탭을 열면 에디터가 다시 보인다

## 다른 사람이 쓰는 법

- 메뉴를 더할 때는 `AppMenuActions`에 함수를 넣고 `Workbench`의 `menuActions`에서 만든다.
- 아직 만들지 않은 버튼은 `onClick`이나 `onSelect`를 빼면 저절로 "개발 중"으로 막힌다.
- 지금만 할 수 없는 버튼에는 `isDisabled`를 쓴다. "개발 중"은 붙지 않는다.

## 헷갈리기 쉬운 것

- `useImperativeHandle`: 부모가 자식 컴포넌트에 일을 시킬 수 있게 함수를 내주는 React 훅.
- `flushSync`: 화면을 바로 그리게 한다. New File은 탐색기가 그려진 뒤에야 입력칸을 띄울 수 있어서 쓴다.

## 한계·다음 이슈

- Close Others와 Close All은 저장하지 않은 내용을 묻지 않고 버린다. 탭 하나를 닫을 때와 같다.
- Edit → Paste는 처음 쓸 때 브라우저가 클립보드 권한을 묻는다.
- Open...과 Go to File의 검색창은 뉴스 파일만 찾는다. 직접 만든 파일은 탐색기에서 연다.
- 후원하기는 후원 받을 곳이 정해지면 다시 넣는다.
