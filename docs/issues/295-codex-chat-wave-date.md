# #295 Codex 탭 익명 전체 채팅에 물결 날짜 줄과 메시지 위 시각 보여 주기

- 이슈: #295 · 담당: 현정 · 작성일: 2026-12-29

## 한 줄 요약

Codex 탭의 날짜 줄 양옆에 물결선이 보이고 시각은 메시지 오른쪽 위에 `1:03 PM`으로 보인다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 새 컴포넌트 | `ChatDateLine` — 물결 날짜 줄 하나를 그린다 |
| 화면 | `CodexChat` — 시각을 이름 옆에서 메시지 오른쪽 위로 옮겼다 |
| 바뀐 것 | `toTimeLine()` — 회원 번호가 없는 익명 메시지도 받는다 |
| 바뀐 것 | `ClaudeCodeChat` — 날짜 줄을 `ChatDateLine`으로 그린다. 보이는 모양은 그대로다 |
| 테스트 | 익명 이름으로 같은 사람인지 가리는지 확인한다 |

## 흐름

```
CodexChat의 Answer: 메시지를 묶고 날짜 줄을 넣을 자리를 정한다 (groupChatMessages, toDateLines)
 → ChatDateLine: 날짜가 있으면 물결 날짜 줄을 그린다
 → MessageLine: toTimeLine()에 메시지와 바로 앞 메시지를 넘긴다
 → 시각이 있으면 오른쪽 위에 그리고 없으면 그리지 않는다
```

## 핵심 컴포넌트·함수

### `toTimeLine()`

- 하는 일: 메시지 위에 적을 시각을 돌려준다. 같은 사람이 같은 분에 이어 보냈으면 `undefined`다.
- 왜: 익명 메시지에는 회원 번호가 없다. 익명 이름은 같은 날에 겹치지 않아서 이름도 함께 비교한다.

```ts
previous !== undefined &&
previous.senderId === message.senderId &&
previous.nickname === message.nickname &&
previous.createdAt.slice(0, 16) === message.createdAt.slice(0, 16)
```

### `ChatDateLine`

- 하는 일: 날짜 양옆에 물결선을 그린다. 날짜가 없으면 아무것도 그리지 않는다.
- 왜: Codex 탭과 Claude Code 탭이 같은 물결 모양을 쓴다.

## 헷갈리기 쉬운 것

- 시각은 `position: absolute`로 올린다. 시각을 한 줄로 두면 목록 번호가 메시지가 아니라 시각 옆에 붙는다.
- 제목 줄에 `z-index: 1`이 있다. 없으면 스크롤할 때 메시지와 시각이 제목 줄을 덮는다.
- `이전 메시지가 없습니다` 줄은 날짜가 아니라서 물결이 없다.

## 한계·다음 이슈

- 날짜 문구는 Codex 탭이 `Dec 29`이고 Claude Code 탭이 `Tue, Dec 29`다.
- 보내지 못한 메시지에는 시각이 없다.
