# #256 Codex 탭에서 익명 전체 채팅 메시지 조회

- 이슈: #256 · 담당: 현정 · 작성일: 2026-12-26

## 한 줄 요약

Codex 탭을 열면 익명 전체 채팅의 최신 메시지 50개가 Codex의 답변처럼 보인다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | 이어진 메시지를 묶어 번호 목록으로 보여 준다 |
| 새 컴포넌트 | `CodexChat` — Codex 탭의 대화와 잠긴 입력창 |
| 새 훅 | `useChatMessages` — 최신 메시지를 받는다 |
| 새 함수 | `groupChatMessages` — 메시지를 묶는다 |
| 새 함수 | `toWorkedForText` — 묶음 위의 글을 만든다 |
| api | `GET /api/public/chat/messages` — 최신 메시지 50개 |
| 바뀐 것 | `SecondarySideBar` — Codex 탭이면 `CodexChat`을 그린다 |
| 테스트 | `npm test` — 묶는 계산을 확인한다 |

## 흐름

```
사용자: Codex 탭을 연다
 → SecondarySideBar: CodexChat을 새로 그린다
 → useChatMessages: 메시지를 요청한다      (받는 중이면 Thinking)
 → api/chat.ts: GET /api/public/chat/messages  (실패하면 실패 문구)
 → groupChatMessages: 이어진 메시지를 묶는다   (메시지가 없으면 빈 화면 문구)
 → CodexChat: 묶음을 그리고 맨 아래로 내린다
```

로그인하지 않아도 볼 수 있다.
다른 탭에 갔다가 돌아와도 메시지를 다시 받는다.

## 핵심 컴포넌트·함수

### `groupChatMessages()`

- 하는 일: 바로 앞 메시지와 10분 넘게 떨어지거나 날짜가 바뀌면 새 묶음을 시작한다.
- 왜: 말풍선으로 나누면 채팅방처럼 보인다. 그래서 이어진 메시지를 Codex 답변 하나처럼 묶었다.
- 날짜로도 나누는 이유: 묶음 위에 날짜를 하나만 적고 익명 이름도 날마다 바뀐다.

```ts
toDate(previous) !== toDate(message) ||
toMilliseconds(message) - toMilliseconds(previous) > MAX_GAP_MS
```

### `LockedComposer`

- 하는 일: Codex 탭의 입력창을 보여 주지만 입력을 막는다.
- 왜: 보내기 API를 아직 연결하지 않았다. 입력을 받으면 보내지 않은 글이 보낸 글처럼 보인다.

## 헷갈리기 쉬운 것

- 서버의 `createdAt`은 한국 시각이고 시간대 표시가 없다. 시간 차이를 잴 때 `+09:00`을 붙인다.
- 맨 위 질문 `What is everyone talking about?`은 실제 메시지가 아니라 고정 문구다.
- 뒤로 가기와 복사와 더 보기 아이콘은 모양만 있고 눌러도 동작하지 않는다.
- `npm test`는 Node에 들어 있는 테스트 기능(`node:test`)을 쓴다. 새 라이브러리를 설치하지 않았다.
- 테스트 파일에서 직접 만든 파일을 import할 때는 `.ts`까지 적는다. Node가 확장자를 대신 찾아 주지 않는다.

## 한계·다음 이슈

- 메시지 보내기와 실시간 받기와 이전 메시지 더 보기는 다음 이슈에서 만든다.
- 로그인한 사용자의 오늘 익명 이름은 보내기 이슈에서 `Read only` 자리에 보여 준다. 백엔드 조회 API(BE #386)가 먼저 필요하다.
- `npm test`는 아직 CI에서 실행하지 않는다.
