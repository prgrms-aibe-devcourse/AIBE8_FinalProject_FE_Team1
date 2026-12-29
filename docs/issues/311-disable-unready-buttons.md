# #311 아직 동작하지 않는 버튼을 개발 중으로 막기

- 이슈: #311 · 담당: Luvys99 · 작성일: 2026-12-29

## 한 줄 요약

동작이 없는 버튼과 메뉴는 흐리게 보이고 눌리지 않으며, 마우스를 올리면 "개발 중"이 보인다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 바뀐 것 | `IconButton` — `onClick`이 없으면 스스로 막는다 |
| 바뀐 것 | `ContextMenu` — `onSelect`와 `submenu`가 둘 다 없는 항목을 막는다 |
| 바뀐 것 | `Dialog` — `onClick`이 없는 버튼을 막는다. 후원하기가 쓴다 |
| 화면 | 탐색기의 Outline·Timeline, Initialize Repository, Run and Debug, Extensions 검색칸, Search의 Replace 칸도 막는다 |
| 화면 | View 메뉴 5개, File → Close Editor, Go → Go to File을 기존 기능에 연결한다 |
| 새 상수 | `NOT_READY_LABEL` — "개발 중" 글자 |

## 흐름

```
버튼을 그릴 때
 → 할 일(onClick·onSelect)이 있나?
    있으면 → 평소 버튼
    없으면 → disabled + "개발 중" 안내

사용자: View → Explorer
 → Workbench.showSideBarView
 → 이미 보고 있으면 그대로 둔다. 아니면 그 화면을 연다
```

## 핵심 컴포넌트·함수

### `ContextMenu`의 `isNotReady`

- 하는 일: 아직 만들지 않은 메뉴 항목인지 가린다
- 왜: 항목마다 표시하지 않아도 된다. 나중에 `onSelect`를 넣으면 저절로 풀린다

```tsx
return !item.onSelect && !item.submenu && !item.isDisabled
```

## 다른 사람이 쓰는 법

- 아직 만들지 않은 버튼은 `onClick`이나 `onSelect`를 빼고 넣으면 된다.
- 만든 기능을 잠시 못 쓰게 할 때는 메뉴 항목에 `isDisabled`를 쓴다. 이때는 "개발 중"이 보이지 않는다.
- `Dialog`의 첫 번째 버튼에는 `onClick`을 꼭 넣는다. 창이 열릴 때 포커스를 받아야 Esc로 닫을 수 있다.

## 한계·다음 이슈

- File → New File은 막아 두었다. 파일 만들기 상태가 `ExplorerView` 안에만 있어서 연결하려면 구조를 옮겨야 한다.
- 후원하기는 후원 받을 곳이 정해지면 연결한다.
