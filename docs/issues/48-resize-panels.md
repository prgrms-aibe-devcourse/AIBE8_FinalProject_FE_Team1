# #48 패널 사이 경계선을 끌어 크기를 바꿀 수 없다

- 이슈: #48 · 담당: 영서 · 작성일: 2026-12-07

## 한 줄 요약

사이드바 | 에디터 | AI agent 창, 에디터 / 터미널 사이 경계선을 끌어서 크기를 바꿀 수 있게 했다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | 경계선에 마우스를 올리면 커서가 ↔ / ↕로 바뀌고, 잠깐 뒤 파란 선이 보인다 |
| 새 컴포넌트 | `Sash` — 끌 수 있는 경계선 (VSCode에서 쓰는 이름) |
| 새 훅 | `useResizableSize` — 패널 크기 하나를 기억하고 최소~최대 안으로 맞춘다 |
| 바뀐 것 | `Workbench` — 경계선 3개를 두고 크기를 `SideBar`·`Panel`·`SecondarySideBar`에 넘긴다 |
| 바뀐 것 | 세 패널 CSS의 고정 크기(300px·240px·380px)를 지우고 props로 받는다 |

## 흐름

```
사용자: 경계선을 누르고 끈다
 → Sash: 누를 때 마우스 위치·지금 크기를 기억 (useRef)
 → 움직일 때: 새 크기 = 시작 크기 + 움직인 거리 × growDirection
 → useResizableSize.resize: 최소~최대 안으로 맞춰 저장 (useState)
 → Workbench가 다시 그려짐 → 패널 style={{ width }} 또는 {{ height }}가 바뀜
 → Monaco(automaticLayout)·터미널(ResizeObserver)이 새 크기에 맞춰 다시 그림
```

## 핵심 컴포넌트·함수

### `Sash`

- 하는 일: 끄는 동안 새 크기를 계산해 `onResize`로 알려준다.
- 왜 `setPointerCapture`: 빨리 끌면 마우스가 경계선 밖(에디터 위)으로 나간다. 그래도 경계선이 계속 마우스 움직임을 받게 한다.
- 왜 `growDirection`: 왼쪽 사이드바는 오른쪽으로 끌면 커지고, 오른쪽 AI agent 창과 아래 터미널은 반대로 작아진다.

```tsx
const movedDistance = getPointerPosition(event) - dragStart.pointerPosition
onResize(dragStart.size + movedDistance * growDirection)
```

### `useResizableSize({ initial, min, max })`

- 하는 일: 크기 하나를 기억하고, 범위를 벗어나면 최소·최대로 맞춘다.
- 크기 범위는 `Workbench`의 상수에 있다: 사이드바 170~600, 터미널 100~600, AI agent 창 220~700.

## 다른 사람이 쓰는 법

- 새로 끌 수 있는 패널을 만들면 `useResizableSize`로 크기를 만들고, 패널 옆에 `<Sash>`를 두고, 패널에 `style={{ width }}`를 넘긴다.

## 헷갈리기 쉬운 것

- `useRef` vs `useState`: 끄는 중 시작 위치는 화면에 보여줄 값이 아니라서 `useRef`에 둔다. 패널 크기는 화면이 바뀌어야 하므로 `useState`.
- 세로 경계선은 `margin: 0 -2px`로 양옆 패널 위에 겹쳐 있다. 사이 간격을 늘리지 않고 잡을 두께(4px)만 만든다.

## 한계·다음 이슈

- 새로고침하면 크기가 처음으로 돌아간다 → #72
- 설정 탭의 Reset Layout → #67
- 창이 아주 작으면 에디터가 너무 좁아질 수 있다 (최대 크기는 창 크기와 상관없는 고정값).
