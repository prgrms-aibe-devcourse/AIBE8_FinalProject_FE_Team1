# #301 자유게시판 공지와 관리자 버튼

- 이슈: #301 · 담당: Luvys99 · 작성일: 2026-12-29

## 한 줄 요약

글 목록 맨 위에 공지가 고정 이슈처럼 보이고, 관리자에게 Pin과 Delete 버튼이 보인다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | 글 목록 맨 위에 핀 아이콘이 붙은 공지 줄. 검색 중에는 숨긴다 |
| 화면 | 관리자면 글에 Pin·Unpin과 Delete, 댓글에 Delete 버튼 |
| 새 훅 | `useNotices` — 공지를 받는다 |
| api | `getNotices`, `pinPost`, `unpinPost`, `deletePostByAdmin`, `deleteCommentByAdmin` (BE #414) |

## 흐름

```
관리자: 글에서 Pin 클릭
 → CommunityView.toggleNotice → PUT /api/admin/posts/{postId}/notice   (실패하면 알림 창)
 → 목록과 공지를 다시 받는다. 앞서 고정한 글은 일반 글로 내려간다
```

## 헷갈리기 쉬운 것

- 버튼을 숨기는 것은 화면만의 일이다. 권한은 서버가 확인한다(관리자가 아니면 403).
- 공지는 위에 보이므로 아래 목록에서는 뺀다.
- 내 글과 댓글은 원래 API로, 다른 회원의 것은 관리자 API로 지운다.

## 한계·다음 이슈

- BE #414가 먼저 배포되어야 한다.
- 공지를 받지 못하면 안내 없이 공지만 보이지 않는다.
