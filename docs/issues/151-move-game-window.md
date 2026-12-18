# #151 게임 작은 창을 옮길 수 없다

- 이슈: #151 · 담당: 영서 · 작성일: 2026-12-15

## 한 줄 요약

게임 작은 창의 제목 줄을 끌어서 화면 어디로든 옮길 수 있다. 화면 밖으로는 나가지 않는다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | 작은 창 제목 줄에 마우스를 올리면 이동 커서, 끌면 창이 따라 움직임 |
| 바뀐 것 | `GameWindow` — 옮긴 거리(`offset`) 상태, 제목 줄 pointer 이벤트, `transform: translate` |
| 바뀐 것 | `GameWindow.module.css` — 제목 줄 `cursor: move`, `touch-action: none` |

## 흐름

```
사용자: 제목 줄을 누름
 → handlePointerDown: 닫기 버튼이면 그냥 둠
   아니면 시작 마우스 위치·옮긴 거리·옮길 수 있는 범위(창에서 화면 네 변까지 남은 거리) 기억
 → handlePointerMove: 옮긴 거리 = 시작 거리 + 마우스가 움직인 거리, 범위 밖이면 끝에 붙임
 → 화면: transform: translate(x, y)로 처음 자리(오른쪽 아래)에서 밀어서 그림
 → handlePointerUp: 끌기 끝
```

## 핵심 컴포넌트·함수

### `GameWindow`의 끌기

- 하는 일: 경계선(`Sash`)과 같은 방식. 누를 때 시작 값을 ref에 두고, 움직일 때 그만큼 바꾼다
- 왜: 끄는 동안 계속 바뀌는 시작 값은 화면에 보일 값이 아니라 ref에 둔다. 위치를 `left`·`top`으로 새로 계산하지 않고 처음 자리(CSS `right`·`bottom`)에서 밀기만 해서 기존 CSS를 그대로 쓴다

```ts
minX: offset.x - windowRect.left,
maxX: offset.x + (window.innerWidth - windowRect.right),
```

## 헷갈리기 쉬운 것

- `setPointerCapture`: 마우스가 제목 줄 밖으로 빨리 나가도 계속 이 요소가 움직임을 받는다
- 창을 닫았다 다시 열면 처음 자리로 돌아온다 (옮긴 거리는 창 컴포넌트 안에만 있다)

## 한계·다음 이슈

- 옮긴 뒤 브라우저 창 크기를 줄이면 작은 창이 화면 밖에 걸칠 수 있다. 다시 끌면 안으로 들어온다
- 옮긴 자리는 새로고침하면 처음 자리로 돌아온다
