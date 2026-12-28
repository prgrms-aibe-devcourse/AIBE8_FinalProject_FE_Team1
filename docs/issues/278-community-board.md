# #278 자유게시판 글 목록·검색·상세 화면

- 이슈: #278 · 담당: Luvys99 · 작성일: 2026-12-29

## 한 줄 요약

활동 막대의 Containers를 누르면 에디터 탭에 이슈 트래커처럼 보이는 자유게시판이 열린다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | 사이드바에 실행 중인 컨테이너 목록, 에디터에 `localhost:5173/community` 주소 줄과 글 목록 또는 글 |
| 새 컴포넌트 | `CommunityView` — 글 목록·검색·상세를 그린다 |
| 새 컴포넌트 | `ContainersView` — 사이드바의 컨테이너 목록. `community`만 눌린다 |
| 새 컴포넌트 | `AddressBar` — 게임 탭에 있던 주소 줄을 떼어 내 게시판과 함께 쓴다 |
| 새 훅·함수 | `usePosts` — 글 목록을 20개씩 받는다 |
| 새 훅·함수 | `usePost` — 글 하나를 받는다 |
| 새 훅·함수 | `formatPostTime` — 쓴 시각을 `12m ago`처럼 바꾼다 |
| api | `GET /api/public/posts` — 글 목록과 검색 |
| api | `GET /api/public/posts/{postId}` — 글 하나. 부를 때마다 조회수가 1 늘어난다 |
| 바뀐 것 | `Workbench` — Containers를 누르면 게시판 탭을 연다. 보던 글 번호를 들고 있다 |

## 흐름

```
사용자: 활동 막대의 Containers 클릭
 → Workbench: 사이드바에 ContainersView, 에디터에 게시판 탭 하나를 연다
 → CommunityView → usePosts(검색어)
 → api/community.ts: GET /api/public/posts   (실패하면 서버의 안내 문장을 보여 준다)
 → 화면: 글 목록                             (없으면 "표시할 이슈가 없습니다.")

사용자: 글 클릭
 → Workbench가 글 번호를 기억하고 주소 줄이 community/{번호}로 바뀐다
 → usePost(번호) → GET /api/public/posts/{번호}   (지운 글이면 404 안내 문장)
```

## 핵심 컴포넌트·함수

### `CommunityView`

- 하는 일: 글을 보는 동안 목록을 지우지 않고 숨긴다.
- 왜: 목록으로 돌아왔을 때 검색어, 더 불러온 글, 스크롤 위치가 그대로 남는다.

```tsx
<div className={styles.page} hidden={isPostOpen}>
  <PostList reloadCount={listReloadCount} onSelectPost={onSelectPost} />
</div>
```

### `usePosts()`

- 하는 일: 첫 페이지를 받고, Load more를 누르면 다음 글을 뒤에 붙인다.
- 왜: 기다리는 동안 검색어가 바뀌면 앞 검색의 글이 섞일 수 있다. 요청할 때와 같은 목록일 때만 붙인다.

```ts
const isSameList = (current: PostsState) =>
  current.keyword === requestKeyword && current.nextCursor === nextCursor
```

## 다른 사람이 쓰는 법

- 브라우저처럼 보이는 탭을 새로 만들 때 `AddressBar`를 쓴다. `path`에는 `localhost:5173/` 뒤의 주소만 넣고, 버튼은 `leftButtons`와 `rightButtons`에 넣는다.

## 헷갈리기 쉬운 것

- `npm run dev`에서는 글을 한 번 열어도 조회수가 2씩 오른다. React의 StrictMode가 개발할 때만 요청을 두 번 보내기 때문이다. 배포용 빌드에서는 1씩 오른다.

## 한계·다음 이슈

- 글 쓰기·고치기·지우기는 #279, 댓글과 좋아요 누르기는 #280에서 만든다.
