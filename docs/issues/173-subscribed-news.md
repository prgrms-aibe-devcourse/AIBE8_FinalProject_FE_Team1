# #173 구독한 키워드 기사 파일 (KEYWORD-05)

- 이슈: #173 · 담당: 태민 · 작성일: 2026-12-21

## 한 줄 요약

뉴스 폴더 아래 `subscription/subscribed` 파일이 생겼다. 로그인하면 구독한 키워드가 붙은 기사를 블록 구분 없이 최신순으로 보여 주고, 끝까지 스크롤하면 20개씩 더 불러온다. 비로그인이면 안내 주석만 보인다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | 탐색기 뉴스 폴더 아래 `subscription/subscribed.tsx` (테마마다 `Subscribed.java`, `subscribed.py` 등). Z로 보면 `subscribedNews` 배열 |
| api | `getSubscribedNews(cursor?)`: `GET /api/news/subscriptions?cursor=` (BE #252, 로그인 필요) |
| 새 훅 | `useSubscribedNews(isSignedIn)`: 로그인 상태에 맞춰 첫 페이지를 받고, `loadMore`, `loadAll`을 준다 |
| 새 함수 | `toSubscribedNewsFileContent(subscribedNews, style)`: 파일 내용(안내 주석 또는 출처 표시 + 배열) |
| 바뀐 것 | `workspaceLayout`: `subscribedNewsFilePath` 계산, `toFileKeys`에 `subscribedNews` 이름표 |
| 바뀐 것 | `useExplorerTree`, `newsFileContent`, `EditorArea`, `Workbench`: GeekNews 파일과 같은 자리에 연결 |
| 바뀐 것 | `toNewsFileContent.ts`: `toArticleFields`를 export해서 같은 기사 필드를 씀 |

## 흐름

```
화면 열기 / 로그인 / 로그아웃
 → Workbench: useSubscribedNews(auth.authState.status === 'signedIn')
 → useSubscribedNews
     ① 로그인 상태가 바뀌면 그리는 중에 기사를 signedOut으로 되돌린다
     ② 비로그인이면 여기서 끝 (API를 부르지 않는다)
     ③ 로그인이면 api/news.ts getSubscribedNews() → 첫 20개
        (기다리는 사이 로그아웃했으면 결과를 버린다. 실패하면 상태바 오류 표시)
 → 탐색기에서 subscribed 파일 열고 Z
 → EditorArea → toNewsFileContentByPath → toSubscribedNewsFileContent
     - signedOut: "로그인하면 구독한 키워드의 기사가 보입니다"
     - loaded: 제목 주석, NewsData.io 출처 표시, subscribedNews 배열
       (비었으면 "구독한 키워드에 걸린 기사가 없습니다", 더 있으면 "스크롤하면 20개씩 더 불러옵니다")
 → 끝까지 스크롤 → loadMore → 다음 20개 이어 붙임
 → 터미널 cat → loadAll로 끝까지 받은 뒤 출력
```

## 핵심 컴포넌트·함수

### `useSubscribedNews(isSignedIn)`

- 하는 일: 로그인했을 때만 구독한 키워드 기사를 받고, 로그인 상태가 바뀔 때마다 처음부터 다시 받는다.
- 왜: 비로그인 요청은 서버가 401을 주므로 부르지 않는다. 다른 계정으로 다시 로그인했을 때 앞 계정의 기사가 남으면 안 돼서, 상태가 바뀌는 순간 기사를 버린다.

```ts
if (previousIsSignedIn !== isSignedIn) {
  setPreviousIsSignedIn(isSignedIn)
  setSubscribedNews(SIGNED_OUT)
}
```

### `toSubscribedNewsFileContent(subscribedNews, style)`

- 하는 일: 상태에 따라 안내 주석, 또는 출처 표시와 `subscribedNews` 배열을 만든다. 에디터와 터미널 cat이 같은 함수를 쓴다.
- 왜: 기사 필드는 카테고리 파일의 `toArticleFields`를 그대로 써서 두 파일의 기사 모양이 같다.

```ts
toComment(style, '구독한 키워드 기사 — 최신순'),
toComment(style, 'Powered by NewsData.io API — https://newsdata.io'),
...style.toArrayLines(SUBSCRIBED_NEWS_VARIABLE_NAME, subscribedNews.articles.map(toArticleFields)),
```

## 헷갈리기 쉬운 것

- **출처 표시를 항상 맨 위에 두는 이유**: 카테고리 파일은 NewsData.io 기사가 `news` 블록에만 있어서 그 블록 위에 출처를 표시한다. 구독 목록은 서버가 두 블록을 섞어서 주고 응답에 블록 구분이 없다. 어느 기사가 NewsData.io 것인지 알 수 없으므로 약관과 NEWS-P08에 따라 맨 위에 항상 둔다.
- **기다리는 사이 로그아웃했을 때 결과를 버리는 두 장치**
  - `isCancelled`: 첫 페이지용이다. 로그아웃하면 effect가 다시 실행되기 전에 return 함수가 `isCancelled = true`로 바꾸고, 늦게 온 첫 페이지를 버린다.
  - `appendPage`의 signedOut 확인: 스크롤로 부른 다음 페이지용이다. `setSubscribedNews((previous) => appendPage(previous, page))`에서 previous가 이미 signedOut이면 붙이지 않는다. `loadAll`도 마지막에 지금 값이 signedOut이면 덮어쓰지 않는다.
- **그리는 중에 setState를 부르는 방법**: [React] props(여기서는 `isSignedIn`)가 바뀔 때 state를 맞추려고, effect 대신 그리는 중에 앞 값과 비교해 setState를 부른다. effect에서 부르면 한 번 더 그리게 되고 oxlint `set-state-in-effect` 경고가 난다.
- **경로를 테마 파일이 아니라 `workspaceLayout`에서 계산하는 이유**: `${newsFolderPath}/subscription/${toNewsFileName('subscribed')}`로 테마마다 이미 있는 뉴스 폴더와 파일 이름 규칙을 그대로 쓴다. 테마 파일 6개에 같은 경로를 한 줄씩 적으면 테마가 늘 때마다 빠뜨리기 쉽다. `toFileKeys`에 `subscribedNews` 이름표를 넣어서 테마를 바꾸면 열린 탭도 새 경로로 따라간다.

## 한계·다음 이슈

- 구독을 바꿨을 때 다시 불러오기는 키워드 파일 이슈에서 한다. 지금은 처음 열 때와 로그인, 로그아웃 때만 다시 받는다.
- 검색(SearchView, Command Palette)은 카테고리 파일만 찾는다. 기술 블로그, 테크 피드 파일도 찾지 않으므로 이 파일도 이번에는 넣지 않았다.
- 로그아웃하면 에디터가 앞 스크롤 위치를 기억해서 한 줄짜리 안내 주석이 화면 위로 밀려 보이지 않는다. 위로 스크롤하면 보인다. 공통 에디터(`NewsEditor`)의 스크롤 유지 동작이라 따로 이슈로 다룬다.
- 페이지를 이어 붙이는 `appendPage`가 `useTechFeed`, `useTechBlog`, `useNewsCategories`, `useSubscribedNews`에 하나씩 있다. 공통 함수로 뺄지 따로 정한다.
