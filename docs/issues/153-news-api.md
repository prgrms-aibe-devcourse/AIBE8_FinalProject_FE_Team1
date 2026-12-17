# #153 뉴스 카테고리 파일을 백엔드 API로 연결

- 이슈: #153 · 담당: 태민 · 작성일: 2026-12-17

## 한 줄 요약

탐색기의 카테고리 파일과 그 안의 기사를 샘플 데이터 대신 백엔드 뉴스 API에서 받아 온다. 카테고리는 9개에서 6개로 줄었다.
같이 표시도 다듬었다. 뉴스 폴더에서 기타(etc) 파일은 항상 맨 아래에 보이고, 뉴스 파일 안의 배열 이름은 `realTimeNews`, `news`가 됐다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| api | `GET /api/public/news/categories` (NEWS-01): 카테고리 6개 `{ category, name, fileName }` |
| api | `GET /api/public/news?category=&block=&cursor=` (NEWS-02): 기사 20개씩 `{ items, nextCursor, hasNext }` |
| 바뀐 것 | `api/news.ts`의 `getNewsCategories`, `getNewsArticles`가 `apiClient`로 서버를 부른다 |
| 지운 것 | `domains/news/sampleNews.ts` (샘플 카테고리 9개와 기사). `api/news.ts` 말고는 쓰는 곳이 없었다 |
| 화면 | 탐색기 카테고리가 6개다. ECONOMY, STOCK, CEO는 백엔드에 없어서 빠졌다 |
| 화면 | 탐색기 뉴스 폴더: 모든 폴더 구조 테마에서 etc 파일이 맨 아래 (예: `... startup.tsx, etc.tsx`, `... Startup.java, Etc.java`) |
| 화면 | 뉴스 파일: `const 실시간_뉴스` → `const realTimeNews`, `const 뉴스` → `const news`. 경로 표시줄 끝도 `realTimeNews` |
| 바뀐 것 | `useExplorerTree` — `ExplorerNode.sortLast` 추가, 뉴스 파일 노드에 카테고리 값으로 표시, `compareFoldersFirst`에 비교 한 단계 추가 (탐색기 담당 영서님 코드) |
| 바뀐 것 | `toNewsFileContent` — `REALTIME_NEWS_VARIABLE_NAME`, `NEWS_VARIABLE_NAME` 값과 예시 주석. 블록을 `실시간_뉴스`라고 부르던 주석 (`EditorArea`, `newsCommands`, `useNewsCategories`, `api/news.ts`) |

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
   (배열 이름은 const realTimeNews, const news. 경로 표시줄 끝은 realTimeNews)

탐색기가 폴더를 그림
 → useExplorerTree.getChildren(폴더 경로)
     toBuiltInNodes: 뉴스 카테고리마다 파일 노드를 만들고, category가 'ETC'면 sortLast: true
     compareFoldersFirst: ① 폴더 먼저 ② sortLast 없는 것 먼저 ③ 이름순
 → 화면: ai, bigtech, ... , startup, (사용자가 만든 파일), etc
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

### `toBuiltInNodes()`의 뉴스 파일 노드

- 하는 일: 뉴스 파일 노드를 만들 때 기타 카테고리에만 `sortLast`를 붙인다.
- 왜: 기타는 주제가 아니라 다른 카테고리에 안 맞는 기사를 모은 곳이라 맨 아래가 자연스럽다. 파일 이름(etc.tsx, Etc.java)은 테마마다 달라서 서버가 주는 카테고리 값(`'ETC'`)으로 고른다.

```ts
const path = layout.newsFilePath(category)
return {
  path,
  name: getNodeName(path),
  kind: 'file',
  sortLast: category.category === SORT_LAST_NEWS_CATEGORY,
}
```

### `compareFoldersFirst()`

- 하는 일: 폴더 우선, 그다음 `sortLast`, 마지막으로 이름순으로 비교한다.
- 왜: `sortLast`가 붙은 노드는 기타 파일 하나뿐이라, 나머지 파일과 다른 폴더의 정렬은 전과 같다. 사용자가 뉴스 폴더에 만든 파일도 이름순 자리에 들어가고 etc는 맨 아래에 남는다.

```ts
if (Boolean(left.sortLast) !== Boolean(right.sortLast)) {
  return left.sortLast ? 1 : -1
}
return left.name.localeCompare(right.name)
```

## 다른 사람이 쓰는 법

- 탐색기에서 어떤 파일을 이름순과 상관없이 맨 아래에 두고 싶으면 그 `ExplorerNode`에 `sortLast: true`를 붙인다.
- 뉴스 파일 배열 이름은 `toNewsFileContent.ts`의 두 상수만 쓴다. 글자를 직접 적지 않는다.

## 확인 결과 (표시 다듬기)

etc 정렬과 배열 이름은 #154 병합 전 dev에서 따로 작업하며 샘플 데이터(카테고리 9개)로 확인했다.

- 테마별 뉴스 폴더 순서: react, nextjs, vue, vanilla, spring, django 모두 etc 파일이 맨 아래 (예: `... stock.tsx, etc.tsx`, `... Stock.java, Etc.java`)
- 뉴스 폴더에 `zzz.tsx`를 새로 만들면 `... stock.tsx, zzz.tsx, etc.tsx`
- ai.tsx를 열고 Z: `const realTimeNews = [`, 경로 표시줄 `src > news > ai.tsx > realTimeNews`. 끝까지 스크롤하면 `const news = [`
- 검색 `AI`: 140 results in 4 files. 터미널 `news ls`, `news grep AI`, `news cat 1` 정상

## 한계·다음 이슈

- 탐색기 카테고리가 9개에서 6개로 줄었다. ECONOMY, STOCK, CEO를 다시 넣을지는 12/24 이후 백엔드와 같이 정한다.
- 뉴스 블록(NewsData.io)은 백엔드에 저장 연결이 아직 없어 지금은 늘 빈 목록이다.
- `workspaceLayout.ts`의 `toNewsBaseName` 주석 예시(`'ai.tsx' → 'ai'`)는 서버가 확장자를 주던 때 기준이다. 이번 이슈에서는 건드리지 않았다.
- 시작 화면 "파일 열기" 카드의 예시 경로(`src/news/ai.tsx`)는 Spring 테마에서도 그대로다.
- Z Hold 모드에서 스크롤해 다음 페이지를 부르는 것은 확인하지 못했다. Toggle 모드에서만 확인했다.
- 경로 표시줄은 뉴스 블록(`const news`)까지 스크롤해도 `realTimeNews`를 보여 준다. 원래 동작 그대로다.
- etc 정렬과 배열 이름은 백엔드 실제 데이터(카테고리 6개)로는 화면 확인을 하지 않았다.
