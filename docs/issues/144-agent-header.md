# #144 AI agent 창을 좁히면 위쪽 탭과 버튼이 겹친다

- 이슈: #144 · 담당: 영서 · 작성일: 2026-12-14

## 한 줄 요약

AI agent 창을 좁히면 New Chat·Show Chats·More Actions 버튼이 뒤에서부터 가려지고, 가장 좁을 때는 Codex·Claude Code 탭과 닫기(X)만 남는다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | 380px: 탭 2개 + 버튼 3개 + X / 290px: 탭 2개 + New Chat + X / 250px(가장 좁음): 탭 2개 + X |
| 바뀐 것 | `SecondarySideBar` — 닫기 버튼을 `actions` 밖으로 빼서 늘 보이게 함 |
| 바뀐 것 | `SecondarySideBar.module.css` — `actions`가 남는 자리만 쓰고, 넘치는 버튼은 다음 줄로 보내 가린다 |
| 바뀐 것 | `Workbench` — AI agent 창 최소 너비 220 → 250 |
| 바뀐 것 | `useResizableSize` — 저장된 크기가 범위를 벗어나면 처음 크기로 시작 |

## 흐름

```
사용자: 에디터 | AI agent 창 경계선을 오른쪽으로 끌기
 → useResizableSize: 250~700 안으로 맞춰 저장
 → SecondarySideBar 위쪽 줄: [탭 2개] [actions: 남는 자리] [X]
 → actions 자리에 다 안 들어가는 버튼은 다음 줄로 넘어가 가려진다
```

## 핵심 컴포넌트·함수

### `.actions` (SecondarySideBar.module.css)

- 하는 일: 한 줄(버튼 높이 22px)만 보여 주고, 자리가 모자라면 뒤쪽 버튼을 다음 줄로 넘겨 가린다.
- 왜: 버튼을 가리는 너비를 숫자로 정하지 않아도 된다. 탭 글자가 바뀌어도 알아서 맞는다. 버튼이 통째로 넘어가서 반쯤 잘린 버튼이 보이지 않는다.
- `::before`(너비 0인 첫 칸): 이 칸이 없으면 버튼이 하나도 안 들어갈 때 첫 버튼이 찌그러진 채 남는다.

```css
.actions {
  flex: 1;
  flex-wrap: wrap;
  height: 22px;
  overflow: hidden;
}
```

### 최소 너비 250px

- 왜: Codex(76px) + Claude Code(115px) + X(22px) + 여백을 더하면 약 241px이다. 220px에서는 X가 창 밖으로 밀려났다.
- 전에 220~249px로 줄여 둔 사람은 저장된 크기가 새 범위를 벗어나므로 처음 크기(380px)로 시작한다.

## 헷갈리기 쉬운 것

- `flex-wrap: wrap`: 한 줄에 다 안 들어가면 다음 줄로 넘긴다. 높이를 한 줄로 막고 `overflow: hidden`을 주면 넘어간 줄은 안 보인다.

## 한계·다음 이슈

- 가려진 버튼도 Tab 키로는 갈 수 있다 (세 버튼 모두 아직 기능이 없다).
