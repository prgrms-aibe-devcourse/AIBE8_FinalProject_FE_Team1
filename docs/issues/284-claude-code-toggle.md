# #284 왼쪽 Claude Code 버튼을 다시 눌러도 대화창이 닫히지 않음

- 이슈: #284 · 담당: Luvys99 · 작성일: 2026-12-29

## 한 줄 요약

왼쪽 막대의 Claude Code 버튼으로 대화창(AI agent 창)을 열고 닫을 수 있다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 바뀐 것 | `Workbench` — 창을 여닫는 `toggleClaudeCode` 추가 |
| 바뀐 것 | `ActivityBar` — props 이름을 `onOpenClaudeCode`에서 `onToggleClaudeCode`로 변경 |

## 흐름

```
사용자: 왼쪽 막대의 Claude Code 버튼 클릭
 → ActivityBar: onToggleClaudeCode 호출
 → Workbench의 toggleClaudeCode
    ① Claude Code 탭이 보임  → 창을 닫는다
    ② 창이 닫혀 있음         → 창을 열고 Claude Code 탭을 보여준다
    ③ Codex 탭이 보임        → 창은 그대로 두고 Claude Code 탭으로 바꾼다
```

## 핵심 컴포넌트·함수

### `toggleClaudeCode()`

- 하는 일: 창이 보이는지와 지금 탭을 보고 닫을지 열지 정한다
- 왜: 전에는 열기만 하는 `openAgent`를 불러서 다시 눌러도 닫히지 않았다. `openAgent`는 에디터 위 버튼도 쓰므로 그대로 두고, 왼쪽 버튼용 함수를 따로 만들었다

```tsx
if (layout.isSecondarySideBarVisible && agentTab === 'claude-code') {
  layout.toggleSecondarySideBar()
  return
}
openAgent('claude-code')
```

## 한계·다음 이슈

- 에디터 오른쪽 위의 Claude Code·Codex 버튼은 지금처럼 열기만 한다
- Claude Code 탭은 아직 서버에 연결되지 않아, 창을 닫으면 입력한 메시지가 사라진다 (X 버튼으로 닫을 때도 같다)
