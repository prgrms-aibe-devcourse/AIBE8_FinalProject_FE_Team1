# #280 자유게시판 댓글과 좋아요 화면

- 이슈: #280 · 담당: Luvys99 · 작성일: 2026-12-29

## 한 줄 요약

자유게시판 글 아래에서 이슈 코멘트처럼 보이는 댓글을 쓰고, 글에 좋아요를 누른다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | 본문 아래에 좋아요 버튼, 댓글 목록, 댓글 쓰는 칸 |
| 새 컴포넌트 | `PostComments` — 댓글을 보여 주고, 쓰고, 고치고, 지운다 |
| 새 훅·함수 | `useComments` — 댓글을 20개씩 받고 바꾼다 |
| 새 훅·함수 | `useCursorList` — 여러 페이지로 나뉜 목록을 받는다. 글 목록과 댓글이 같이 쓴다 |
| api | `GET /api/public/posts/{postId}/comments`, `POST /api/posts/{postId}/comments` |
| api | `PATCH /api/comments/{commentId}`, `DELETE /api/comments/{commentId}` |
| api | `POST /api/posts/{postId}/likes`, `DELETE /api/posts/{postId}/likes` |
| 바뀐 것 | `usePosts` — 페이지를 받는 코드를 `useCursorList`로 옮겼다 |
| 바뀐 것 | `CommunityView` — 글에서 바뀐 숫자를 목록에도 보여 준다 |

## 흐름

```
사용자: 댓글을 쓰고 Comment 클릭   (로그인하지 않았으면 로그인 선택창. 쓰던 글자는 남는다)
 → PostComments → useComments.addComment
 → api/community.ts: POST /api/posts/{postId}/comments
     400  입력칸 아래에 이유 (빈칸, 500자 초과, 욕설)
     404  입력칸 아래에 "글을 찾을 수 없습니다."
 → 화면: 댓글이 맨 끝에 붙고 댓글 수가 1 늘어난다

사용자: 좋아요 클릭
 → CommunityView의 toggleLike → POST 또는 DELETE /api/posts/{postId}/likes
     실패하면 오른쪽 아래 알림 창에 이유
 → 화면: 서버가 돌려준 수와 내 상태로 바뀐다
```

## 핵심 컴포넌트·함수

### `useCursorList()`

- 하는 일: 첫 페이지를 받고, Load more를 누르면 다음 페이지를 뒤에 붙인다.
- 왜: 글 목록과 댓글이 같은 일을 한다. 늦게 온 응답을 막는 코드를 두 번 쓰지 않으려고 하나로 모았다.

### `useComments()`

- 하는 일: 방금 쓴 댓글을 받은 목록과 따로 들고 있다가 맨 끝에 붙인다.
- 왜: 새 댓글은 마지막 페이지에 있다. 뒤 페이지를 아직 안 받았어도 내 댓글이 바로 보여야 한다. Load more로 같은 댓글을 받으면 한 번만 보여 준다.

```ts
return [
  ...received,
  ...created.filter((comment) => !receivedIds.has(comment.commentId)),
]
```

## 다른 사람이 쓰는 법

- `useCursorList(loadPage, reloadKey)`: `loadPage`는 `useCallback`으로 감싸서 넘긴다. 매번 새 함수를 넘기면 목록을 끝없이 다시 받는다.

## 헷갈리기 쉬운 것

- 좋아요나 댓글 뒤에 글을 다시 받지 않고 화면의 값만 고친다(`changePost`). 글을 다시 받으면 조회수가 늘어나기 때문이다.

## 한계·다음 이슈

- 다른 사람이 쓴 새 댓글은 새로고침해야 보인다.
- 신고와 사진 올리기는 아직 없다.
