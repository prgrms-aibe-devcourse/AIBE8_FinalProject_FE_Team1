# #243 마이페이지에서 친구·차단 관리하기

- 이슈: #243 · 담당: Luvys99 · 작성일: 2026-12-24

## 한 줄 요약

마이페이지 Friends 목차에서 친구 코드로 친구를 추가하고, 친구와 차단 목록을 관리한다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 새 화면 | `vscode/FriendsSection` — 내 코드, 친구 추가, 친구 목록, 차단 목록 |
| 새 화면 | `vscode/FriendAddForm` — 코드로 상대를 찾고 확인한 뒤 추가 |
| 새 화면 | `vscode/BlockedMembers` — Show Blocked를 눌렀을 때만 나오는 차단 목록 |
| 새 화면 | `vscode/FriendConfirmDialog` — 삭제·차단 확인 창 |
| 새 api | `api/friend.ts`, `api/block.ts` — 백엔드 친구(BE #323)·차단(BE #322) 요청 |
| 새 훅 | `domains/friend/` — `useFriends`, `useBlockedMembers` |
| 바뀐 것 | `MyPage` — Friends 목차, 처음 보여 줄 목차(`initialSection`) |
| 바뀐 것 | `ActivityBar` — 계정 메뉴와 톱니바퀴 메뉴의 Friends가 이 화면을 연다 |
| 바뀐 것 | 친구를 `domains/chat`에서 `domains/friend`로 나누고 문서를 맞췄다 |

## 흐름

```
메뉴 Friends → onOpenMyPage('Friends') → MyPage → FriendsSection
     → useFriends()가 GET /api/friends (실패하면 안내 문구)

코드 입력 → Find → GET /api/friends/codes/{코드}
     → 닉네임 확인 → Add → POST /api/friends → 친구 목록 다시 받기
     (없는 코드·내 코드·이미 친구면 서버가 준 문구를 보여 준다)

Remove → 확인 창 → DELETE /api/friends/{memberId} → 친구 목록 다시 받기
Block  → 확인 창 → POST /api/blocks → 친구 목록과 펼쳐 둔 차단 목록 다시 받기

Show Blocked → BlockedMembers가 그려지며 GET /api/blocks
     → Unblock → DELETE /api/blocks/{memberId} → 차단 목록 다시 받기
```

## 핵심 메서드

### `useFriends()`

- 하는 일: 친구 목록을 받고, 다시 받는 `reload`를 준다
- 왜: 추가·삭제 같은 관리 동작은 넣지 않았다. 채팅·게임처럼 친구를 고르기만 하는 화면도 그대로 쓸 수 있다

### `FriendsSection`의 `blockCount`

- 하는 일: 차단할 때마다 1씩 늘려 `BlockedMembers`의 `key`로 넘긴다
- 왜: 차단 목록을 펼친 채 차단하면 목록이 옛것으로 남는다. key가 바뀌면 React가 새로 만들어 다시 받는다

```tsx
{isBlockedListOpen && <BlockedMembers key={blockCount} />}
```

## 다른 사람이 쓰는 법

- 친구를 고르는 화면은 `useFriends()`의 `friends`를 쓴다. 상대는 `memberId`로 가리킨다
- 채팅·커뮤니티에 차단 버튼을 붙일 때는 `api/block.ts`의 `createBlock(memberId)`를 부른다

## 한계·다음 이슈

- 상대가 나를 추가하거나 지운 것은 실시간으로 바뀌지 않는다. Friends를 다시 열면 보인다
- 차단은 친구 목록에서만 할 수 있다. 채팅·커뮤니티가 생기면 그 화면에 붙인다
- 게임에서 친구 고르기는 대장간 친구 결투, 오목 친구 대국 이슈에서 한다
