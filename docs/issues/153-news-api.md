# #153 뉴스 카테고리 파일을 백엔드 API로 연결

- 이슈: #153 · 담당: 태민 · 작성일: 2026-12-17

## 한 줄 요약

탐색기의 카테고리 파일과 그 안의 기사를 샘플 데이터 대신 백엔드 뉴스 API에서 받아 온다. 카테고리는 9개에서 6개로 줄었다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| api | `GET /api/public/news/categories` (NEWS-01): 카테고리 6개 `{ category, name, fileName }` |
| api | `GET /api/public/news?category=&block=&cursor=` (NEWS-02): 기사 20개씩 `{ items, nextCursor, hasNext }` |
| 바뀐 것 | `api/news.ts`의 `getNewsCategories`, `getNewsArticles`가 `apiClient`로 서버를 부른다 |
| 지운 것 | `domains/news/sampleNews.ts` (샘플 카테고리 9개와 기사). `api/news.ts` 말고는 쓰는 곳이 없었다 |
| 화면 | 탐색기 카테고리가 6개다. ECONOMY, STOCK, CEO는 백엔드에 없어서 빠졌다 |

## 흐름

```
사용자: 페이지 열기
 → useNewsCategories (훅)
     ① getNewsCategories() → GET /api/public/news/categories → 6개
     ② 카테고리마다 getNewsArticles(category, 'REALTIME') → GET /api/public/news?category=AI&block=REALTIME
        (cursor가 없으면 axios가 파라미터를 빼고 보낸다)
      (실패하면 hasLoadError = true → 상태바에 경고, 탐색기는 빔)
 → 화면: 탐색기에 ai.tsx 등 6개 (확장자와 대소문자는 폴더 구조 테마가 붙임. Spring이면 Ai.java)

사용자: 카테고리 파일을 열고 끝까지 스크롤
 → NewsEditor onScrollToEnd → useNewsCategories.loadMore(category)
 → getNewsArticles(category, 'REALTIME', nextCursor) → ...&cursor=MHwy...
 → 실시간을 다 불러오면(hasNext=false) getNewsArticles(category, 'NEWS')
 → 화면: 기사가 20개씩 이어 붙음. 뉴스 블록이 빈 목록이면 "Powered by NewsData.io" 주석 없이 실시간 블록만 보임
```

## 핵심 컴포넌트·함수

### `getNewsArticles()`

- 하는 일: 카테고리, 블록, cursor로 기사 한 페이지를 받는다.
- 왜: cursor를 `params`에 그대로 넣으면 undefined일 때 axios가 키를 빼고 보낸다. 첫 페이지에 `?cursor=`가 붙지 않아야 서버가 cursor 없는 요청으로 보고 Redis 캐시를 쓴다 (BE #189).

```ts
const response = await apiClient.get<CursorResponse<NewsArticle>>(
  '/api/public/news',
  { params: { category, block, cursor } },
)
return response.data
```

### `getNewsCategories()`

- 하는 일: 카테고리 6개를 서버의 선언 순서대로 받는다.
- 왜: 서버가 주는 `fileName`은 확장자가 없는 `ai`다. 확장자와 대소문자는 폴더 구조 테마가 붙이므로(`toNewsBaseName`, `toNewsFileName`) 화면 코드는 바꾸지 않았다.

```ts
const response = await apiClient.get<NewsCategoryResponse[]>(
  '/api/public/news/categories',
)
return response.data
```

## 한계·다음 이슈

- 탐색기 카테고리가 9개에서 6개로 줄었다. ECONOMY, STOCK, CEO를 다시 넣을지는 12/24 이후 백엔드와 같이 정한다.
- 뉴스 블록(NewsData.io)은 백엔드에 저장 연결이 아직 없어 지금은 늘 빈 목록이다.
- `workspaceLayout.ts`의 `toNewsBaseName` 주석 예시(`'ai.tsx' → 'ai'`)는 서버가 확장자를 주던 때 기준이다. 이번 이슈에서는 건드리지 않았다.
- 시작 화면 "파일 열기" 카드의 예시 경로(`src/news/ai.tsx`)는 Spring 테마에서도 그대로다.
- Z Hold 모드에서 스크롤해 다음 페이지를 부르는 것은 확인하지 못했다. Toggle 모드에서만 확인했다.
