# #260 Codex 탭에서 익명 전체 채팅 메시지 보내기

- 이슈: #260 · 담당: 현정 · 작성일: 2026-12-26

## 한 줄 요약

로그인한 회원이 Codex 탭에서 익명 메시지를 보내고 자기 오늘 익명 이름을 본다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | 로그인하면 입력창이 열리고 `Read only` 자리에 익명 이름이 보인다 |
| 바뀐 컴포넌트 | `Composer` — 잠긴 입력창(`LockedComposer`)을 보내기 입력창으로 바꿨다 |
| 바뀐 훅 | `useChatMessages` — 메시지를 보내고 익명 이름을 받는다 |
| api | `POST /api/chat/messages` — 메시지를 보낸다 |
| api | `GET /api/chat/nicknames/me` — 내 오늘 익명 이름 (BE #386) |
| 고친 것 | 0시를 넘겨 보낸 메시지 아래에 어제 날짜가 붙지 않는다 |

## 흐름

```
사용자: 로그인하고 Codex 탭을 연다
 → useChatMessages: 익명 이름을 요청한다
 → api/chat.ts: GET /api/chat/nicknames/me   (실패하면 이름 자리를 비운다)
 → Composer: 이름을 보여 준다                (로그인하지 않으면 Read only)

사용자: 글을 쓰고 Enter를 누른다
 → Composer: 보내는 동안 글을 고치지 못하게 한다
 → useChatMessages.sendMessage()
 → api/chat.ts: POST /api/chat/messages      (실패하면 실패 문구를 보이고 글을 남긴다)
 → CodexChat: 목록 맨 아래에 붙이고 끝까지 내린다
```

## 핵심 컴포넌트·함수

### `sendMessage()`

- 하는 일: 메시지를 보내고 서버가 저장한 메시지를 목록에 붙인다.
- 이름도 함께 맞추는 이유: 0시가 지나면 이름이 바뀐다. 방금 쓴 이름이 지금 이름이다.

```ts
const sent = await sendChatMessage(content)
setMessages((current = []) => [...current, sent])
setNickname(sent.nickname)
```

### `Composer`

- 하는 일: 글을 받아 보내고 실패하면 이유를 보여 준다.
- 글을 남기는 이유: 고치거나 그대로 다시 보낼 수 있다.
- 잠그는 때: 로그인하지 않았거나 메시지 목록을 아직 받지 못했을 때다.

## 헷갈리기 쉬운 것

- `readOnly`는 글을 고치지 못하게 하지만 커서는 남긴다. `disabled`는 커서도 없앤다.
- 300자 제한은 서버가 검사한다. 화면의 `maxLength`는 이모지 하나를 두 글자 이상으로 세서 서버와 다르다.

## 한계·다음 이슈

- 다른 사람이 새로 보낸 메시지는 Codex 탭을 다시 열어야 보인다. 실시간 받기는 다음 이슈에서 만든다.
- 탭을 열어 둔 채 0시가 지나면 메시지를 보내거나 탭을 다시 열 때까지 어제 이름이 보인다.
