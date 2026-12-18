# #57 기사를 처음 몇 개만 볼 수 있다 (스크롤하면 20개씩 더)

- 이슈: #57 · 담당: 영서 · 작성일: 2026-12-07

## 한 줄 요약

뉴스 파일을 끝까지 스크롤하면 기사가 20개씩 더 붙고, `실시간_뉴스`를 다 불러오면 아래에 `// Powered by NewsData.io API`와 `const 뉴스 = [...]` 블록이 이어진다 (서비스 정책 NEWS-P02·P03·P08).

## 한 일

| 종류 | 내용 |
| --- | --- |
| api | `api/news.ts` — `getNewsCategories()`(NEWS-01), `getNewsArticles(category, block, cursor)`(NEWS-02, 20개씩). 지금은 샘플 데이터가 답한다 |
| api | `api/cursorResponse.ts` — 목록 공통 응답 `{ items, nextCursor, hasNext }` |
| 바뀐 것 | `useNewsCategories` — 카테고리마다 불러온 실시간·뉴스 기사와 다음에 불러올 곳(`nextPage`)을 들고, `loadMore`로 이어 붙인다. `NewsCategory` 타입이 여기로 옮겨졌다 |
| 바뀐 것 | `toNewsFileContent` — 뉴스 블록과 출처 주석, 더 남았으면 맨 아래 `// 스크롤하면 20개씩 더 불러옵니다` |
| 바뀐 것 | `NewsEditor` — 마지막 줄 근처가 보이면 `onScrollToEnd`, 읽기 전용 파일 내용이 바뀌면 달라진 뒷부분만 바꾼다 |
| 바뀐 것 | `sampleNews` — 서버처럼 20개씩 잘라 준다. `ai.tsx`는 실시간 45개·뉴스 25개 |
| 바뀐 것 | 터미널 `news` 명령어도 뉴스 블록 기사를 포함 |

## 흐름

```
화면 열림 → getNewsCategories → 카테고리마다 getNewsArticles(REALTIME) 첫 20개
뉴스를 보며(Z) 끝까지 스크롤 → NewsEditor.onScrollToEnd → loadMore(카테고리)
 → nextPage가 REALTIME이면 다음 20개, 실시간이 끝났으면 NEWS 첫 페이지 → … → 둘 다 끝나면 nextPage 없음
 → 파일 내용이 길어짐 → NewsEditor가 뒷부분만 바꿔 스크롤 위치 유지
```

## 핵심 컴포넌트·함수

### `toNextPage(block, page)`

- 같은 블록에 더 있으면 그 블록의 다음 커서, 실시간이 끝나면 뉴스 블록 첫 페이지, 뉴스까지 끝나면 `undefined`. 실시간을 다 본 뒤 뉴스로 넘어가는 규칙(NEWS-P02)이 여기 한 곳에 있다.

### 끝에 닿았는지 재는 법

- 처음에는 픽셀(스크롤 높이 − 위치 − 화면 높이)로 쟀는데, VSCode처럼 마지막 줄 아래 빈 공간이 있어(scrollBeyondLastLine) 끝까지 내려도 450px이 남아 불러오지 않았다. 그래서 "화면에 보이는 마지막 줄 번호"가 마지막 줄에서 10줄 안이면 끝으로 본다.

## 헷갈리기 쉬운 것

- 기사를 더 불러와 에디터 글이 바뀌어도 "저장 안 됨"(탭 ●, 탐색기 배지)으로 보지 않는다. 읽기 전용 파일의 변경은 사용자가 고친 것이 아니기 때문이다.
- `loadingCategoriesRef`: 스크롤 이벤트가 여러 번 와도 같은 페이지를 두 번 요청하지 않게 막는다. 화면에 보일 값이 아니라 `useRef`.

## 한계·다음 이슈

- 기사가 0개일 때 화면 → #58
- 백엔드 API가 생기면 `api/news.ts`의 두 함수 안만 `apiClient` 호출로 바꾼다.
- 처음에 9개 카테고리의 첫 페이지를 한꺼번에 요청한다 (검색이 모든 파일을 찾아야 해서). 서버에서는 첫 페이지가 캐시라 부담이 적다(NEWS-P04).
