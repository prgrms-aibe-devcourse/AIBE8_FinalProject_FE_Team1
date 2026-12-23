# #224 구독한 기사 파일을 키워드별 블록과 hover 창으로 (KEYWORD-05)

- 이슈: #224 · 담당: 태민 · 작성일: 2026-12-23

## 한 줄 요약

구독한 기사 파일을 테크 피드 구독한 글 파일과 같은 키워드별 블록 모양으로 바꾸고, 변수 이름이나 "더 보기" 줄에서 그 키워드 기사 전체를 hover 창으로 본다. #222에서 공통으로 뺀 부품을 그대로 쓴다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 새 api | `getSubscribedNewsBlocks()` — `GET /api/news/subscriptions/blocks`. 키워드마다 `{ keywordId, word, totalCount, articles(최신 5개) }` |
| 새 api | `getSubscribedKeywordNews(keywordId, cursor?)` — `GET /api/news/subscriptions/{keywordId}/articles`. 그 키워드 기사 20개씩 |
| 지움 | `getSubscribedNews`, `useSubscribedNews`의 `loadMore`, `loadAll` — 끝까지 불러오기를 더 하지 않는다 |
| 바뀐 것 | `toSubscribedNewsFile` — `toKeywordBlocksFile`(#222)로 블록 글과 마우스 자리를 같이 만든다 |
| 바뀐 것 | `useSubscribedNews` — 로그인하면 블록 api를 한 번 부르고, 구독을 바꾸면 `reload()`로 다시 부른다 |
| 바뀐 것 | `EditorArea` — 뉴스 창 상태(`useKeywordPopover`)를 테크 피드와 따로 하나 더 두고, 뉴스 창을 따로 그린다 |
| 바뀐 것 | `KeywordArticlesPopover` — 선택 prop `attribution`. 있으면 제목 줄 아래에 `// 출처` 한 줄 |
| 바뀐 것 | `Workbench`, `newsFileContent` — 블록 파일 글을 터미널과 검색에 넘긴다 |

## 흐름

```
로그인 → useSubscribedNews: getSubscribedNewsBlocks()
 → EditorArea: toSubscribedNewsFile(블록, 언어 모양)
     → toKeywordBlocksFile: 블록 글 + 마우스 자리 (뉴스 문구, toArticleFields)
 → NewsEditor hotspots: 자리에 마우스 1초 또는 클릭 → 뉴스 창 상태(subscribedNewsPopover)가 연다
 → KeywordArticlesPopover(loadPage=getSubscribedKeywordNews, toFields=toArticleFields,
                          typeName='Article', attribution=NewsData 출처)
     → useKeywordArticles: 첫 20개, 끝까지 스크롤하면 다음 20개
키워드 파일에서 구독, 해제 → reload() → 블록이 바로 바뀐다
```

## 핵심 컴포넌트·함수

### `toSubscribedNewsFile(subscribedNews, style)`

- 하는 일: 비로그인이면 안내 주석, 구독이 없으면 구독 안내 주석, 있으면 키워드마다 블록을 쓴다.
- 파일 맨 위 세 줄: 구독한 키워드 목록, NewsData 출처, 사용법.

```ts
toMoreText: (block) => {
  const rest = block.totalCount - SUBSCRIBED_NEWS_BLOCK_SIZE
  return rest > 0 ? `▸ ${block.word} 기사 ${rest}개 더 보기` : undefined
}
```

### 뉴스 창 상태

- `EditorArea`에 `useKeywordPopover()`를 하나 더 둔다 (`subscribedNewsPopover`).
- 뉴스를 끄거나(Alt+X) 다른 파일로 옮기면 useEffect가 뉴스 창을 닫는다.

## 다른 사람이 쓰는 법

- 키워드별 블록 파일을 또 만들 때는 `toKeywordBlocksFile`에 문구와 `toFields`, `toMoreText`만 넘긴다. 자리 세기는 새로 짜지 않는다.
- 창에 출처 줄이 필요하면 `KeywordArticlesPopover`에 `attribution`을 넘긴다. 없으면 줄이 생기지 않는다.

## 헷갈리기 쉬운 것

- **창 상태를 테크 피드와 나눈 이유**
  - 테크 피드 창의 여닫는 조건은 지웅님 코드이고, 이번에 건드리지 않기로 했다. 상태를 같이 쓰면 그 조건에 뉴스 파일 경로를 끼워 넣어야 한다.
  - 상태가 둘이면 한 파일의 창이 다른 파일로 따라오지 않는다. 테크 피드 파일과 뉴스 파일을 오가도 창이 섞이지 않는 것을 화면에서 확인했다.
  - 화면에 그리는 창은 늘 하나다. 열린 파일이 둘 중 하나뿐이라서다.
- **"더 보기" 개수는 `totalCount - 5`**
  - 블록에는 최신 5개만 있고, 나머지 개수는 백엔드가 준 `totalCount`로 센다. `articles.length`로 빼지 않는 건, 5개보다 적게 오면 그게 전부라서다.
  - 5개 이하면 남은 기사가 없으니 "더 보기" 줄을 넣지 않는다. 변수 이름에서는 창을 그대로 열 수 있다.
  - 테크 피드는 남은 글이 없어도 "전체 보기" 줄을 넣는다. 같은 블록 함수에서 `toMoreText`가 `undefined`를 돌려주는지로 갈린다.
- **창 안에 NewsData 출처를 붙인 이유**
  - NewsData.io 약관과 서비스 정책 NEWS-P08은 NewsData 기사를 보여 주는 곳에 출처를 표시하게 한다 (#173에서 파일 맨 위에 둔 이유와 같다).
  - 창은 파일 맨 위 출처 줄과 떨어진 곳에 기사를 따로 보여 주고, 스크롤하면 맨 위 줄이 안 보인다. 그래서 창 안 제목 줄 아래에도 붙였다.
  - 테크 피드 창에는 붙이지 않는다. `attribution`은 선택 prop이라 테크 피드는 그대로다.
- **동작 변경**: 터미널 `cat`, `grep`, 검색이 키워드마다 5개만 본다. 전에는 끝까지 불러와서 봤다. 테크 피드 구독한 글 파일과 같다.

## 한계·다음 이슈

- 마우스 자리 맨 끝 글자의 오른쪽 반에서는 hover와 클릭이 안 된다. `NewsEditor`의 `toTargetHotspot`이 Monaco가 반올림한 칸을 `column < endColumn`으로 비교해서다. 테크 피드와 같이 쓰는 지웅님 코드라 이번 범위 밖이다.
- 백엔드: 옛 `GET /api/news/subscriptions`는 이 PR이 머지된 뒤 지운다.
