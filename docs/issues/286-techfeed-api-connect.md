# #286 feat: 테크 피드 화면을 실제 API에 연결하고 샘플 데이터 지우기

- 이슈: #286 · 담당: 지웅 · 작성일: 2026-12-29

## 한 줄 요약

테크 피드 파일(GeekNews, Hacker News, 키워드 구독)이 샘플 글 대신 백엔드에서 받은 글을 보여 준다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| api | `GET /api/public/tech-feeds/geeknews/articles` — 최근 7일 글을 20개씩 |
| api | `GET /api/public/tech-feeds/hacker-news/top`, `/latest` — 인기글과 최신글 |
| api | `GET /api/public/keywords` — 구독할 수 있는 키워드 (뉴스와 같은 목록) |
| api | `/api/tech-feeds/subscriptions` — 구독 조회·추가·해제, 구독한 글 (로그인 필요) |
| 바뀐 것 | `useTechFeedSubscription` — 로그인 여부에 따라 구독을 받고, 비로그인이면 로그인 선택창을 연다 |
| 바뀐 것 | `techFeedFiles` — Hacker News 주석의 글 수를 받은 글 수로 적는다 |
| 지운 것 | `sampleTechFeed.ts`, `sampleTechFeedSubscription.ts` |

## 흐름

```
화면이 처음 열림
 → api/techFeed.ts: GeekNews 첫 20개, Hacker News 인기글·최신글을 받는다
 → 사용자가 geeknews 파일을 아래로 스크롤
 → getGeekNewsArticles(nextCursor): 다음 20개를 받아 뒤에 붙인다

keywords 파일에서 줄 옆을 누름
 → useTechFeedSubscription.toggleSubscription()
      비로그인: 구독 API를 부르지 않고 로그인 선택창을 연다
      로그인: 구독 또는 해제 요청 → 성공하면 점을 바꾸고 구독한 글을 다시 받는다
```

## 핵심 컴포넌트·함수

### `getGeekNewsArticles(cursor?)`

- 하는 일: GeekNews 글을 20개씩 받는다. 첫 페이지는 `cursor`를 비운다
- 왜: 샘플 함수와 받는 값·돌려주는 모양이 같아서, 화면 코드는 고치지 않고 이 함수 안만 바꿨다

```tsx
const response = await apiClient.get<CursorResponse<GeekNewsArticle>>(
  '/api/public/tech-feeds/geeknews/articles',
  { params: { cursor } },
)
return response.data
```

### `useTechFeedSubscription({ isSignedIn, onSignInRequired, onError })`

- 하는 일: 키워드 목록, 내 구독, 구독한 글을 받고 구독을 켜고 끈다
- 왜: 구독 API는 로그인이 필요하다(비로그인 401). 그래서 로그인했을 때만 부르고, 로그인 상태가 바뀌면 앞 계정의 점과 글을 지운다

## 헷갈리기 쉬운 것

- `cursor`는 서버가 준 `nextCursor`를 그대로 돌려보내는 값이다. 화면에서 해석하지 않는다
- 테크 피드 구독은 뉴스 구독과 따로 저장된다. 키워드 목록만 같다

## 한계·다음 이슈

- 로컬 백엔드는 `localhost:5173`에서 온 요청만 허용한다. 다른 포트로 화면을 켜면 글이 보이지 않는다
