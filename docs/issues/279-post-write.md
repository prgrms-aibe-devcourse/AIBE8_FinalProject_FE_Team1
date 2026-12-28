# #279 자유게시판 글 쓰기·고치기·지우기 화면

- 이슈: #279 · 담당: Luvys99 · 작성일: 2026-12-29

## 한 줄 요약

자유게시판에서 New Issue 화면처럼 보이는 입력칸으로 글을 쓰고, 내 글을 고치고 지운다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | 글 목록에 `New Issue` 버튼, 내 글에 `Edit`·`Delete` 버튼 |
| 새 컴포넌트 | `PostForm` — 제목·내용·출처 링크 입력칸. 새 글과 고치기에 같이 쓴다 |
| 새 훅·함수 | `usePostForm` — 입력값을 들고 저장하고, 실패 이유를 칸별로 나눈다 |
| 새 훅·함수 | `countCharacters` — 글자 수를 서버와 같은 방법으로 센다 |
| api | `POST /api/posts`, `PATCH /api/posts/{postId}`, `DELETE /api/posts/{postId}` |
| 바뀐 것 | `EditorArea` — 다른 탭을 봐도 게시판을 지우지 않고 숨긴다 |
| 바뀐 것 | `CommunityView` — 지금 보이는 화면(목록·글·쓰기·고치기)을 직접 들고 있다 |
| 바뀐 것 | `FriendConfirmDialog` → `ConfirmDialog` — 글 지우기도 쓰게 되어 이름만 바꿨다 |

## 흐름

```
사용자: New Issue 클릭   (로그인하지 않았으면 로그인 선택창이 열린다)
 → CommunityView: 글쓰기 화면으로 바꾼다. 주소 줄은 community/new
 → PostForm → usePostForm: 입력값을 저장한다
 → api/community.ts: POST /api/posts
     400 INVALID_INPUT_EXCEPTION  칸마다 아래에 이유
     400 PROFANITY_EXCEPTION      내용 칸 아래에 욕설 안내
     401 UNAUTHORIZED_EXCEPTION   로그인 선택창
 → 화면: 저장한 글이 열리고 목록도 다시 받는다

사용자: 내 글에서 Delete 클릭
 → ConfirmDialog로 한 번 더 묻는다
 → DELETE /api/posts/{postId} → 목록으로 돌아간다
```

## 핵심 컴포넌트·함수

### `EditorArea`의 게시판 자리

- 하는 일: 게시판 탭이 열려 있는 동안에는 다른 탭을 봐도 게시판을 숨기기만 한다.
- 왜: 급히 탭을 바꾸는 일이 많은 서비스다. 화면을 지우면 쓰던 글도 함께 사라진다. 탭을 닫으면 사라진다.

```tsx
{openTabIds.includes(toWebTabId('community')) && (
  <div className={styles.community} hidden={webTab?.page !== 'community'}>
```

### `usePostForm()`

- 하는 일: 저장하고, 실패하면 쓰던 글은 두고 안내만 보여 준다.
- 왜: 글자 수와 욕설 규칙은 서버에만 둔다. 화면에도 따로 두면 두 규칙이 달라질 수 있다. 화면은 글자 수를 보여 주기만 한다.

## 다른 사람이 쓰는 법

- 되돌리기 어려운 일을 하기 전에 물을 때 `ConfirmDialog`를 쓴다. `onConfirm`이 에러를 던지면 창이 닫히지 않고 이유가 보인다.

## 헷갈리기 쉬운 것

- `'😀'.length`는 2다. 서버는 1글자로 세므로 `[...text].length`로 센다.

## 한계·다음 이슈

- 게시판 탭을 닫거나 Cancel·Back을 누르면 쓰던 글이 묻지 않고 사라진다.
- 서버가 제목과 내용 중 어디에 욕설이 있는지 알려 주지 않아서, 안내는 늘 내용 칸 아래에 나온다.
- 댓글과 좋아요는 #280에서 만든다.
