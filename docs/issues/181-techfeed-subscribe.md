# #181 테크 피드 구독 폴더 (키워드 브레이크포인트 구독, 구독한 글)

- 이슈: #181 · 담당: 지웅 · 작성일: 2026-12-21

## 한 줄 요약

탐색기 `techfeed` 폴더를 `hackernews/`, `geeknews/`, `subscribe/`로 나눴다. `subscribe/keywords` 파일에서 키워드 줄 번호 옆을 누르면 구독되고 빨간 점이 찍히며, `subscribe/subscribed` 파일에 구독한 키워드가 들어간 GeekNews·HN 글이 최신순으로 보인다. 지금은 샘플 데이터로 동작한다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | 탐색기 `techfeed/hackernews/hackernews.tsx`, `techfeed/geeknews/geeknews.tsx`, `techfeed/subscribe/keywords.tsx`, `techfeed/subscribe/subscribed.tsx` (테마마다 확장자가 다르다: `.java`, `.py`, `.js`, `.ts`) |
| 새 함수 | `toTechFeedKeywordsFile` — 키워드를 배열 하나에 한 줄씩, 카테고리는 배열 안 주석. 파일 글과 "줄 번호 → keywordId" 목록을 함께 만든다 |
| 새 함수 | `toTechFeedSubscribedFileContent` — 구독한 글 배열 (`const 구독한_글 = [...]`) |
| 새 훅 | `useTechFeedSubscription` — 키워드 목록, 내 구독 id, 구독한 글, 구독·해제 토글, 스크롤로 더 불러오기 |
| api | `getTechFeedKeywordGroups`, `getMyTechFeedSubscriptions`, `createTechFeedSubscription`, `deleteTechFeedSubscription`, `getTechFeedSubscribedArticles` — 지금은 샘플(`sampleTechFeedSubscription.ts`)이 답한다 |
| 바뀐 것 | 폴더 구조 테마 6개 경로, `workspaceLayout`, `useExplorerTree`, `newsFileContent`(터미널 `cat`), `EditorArea`, `Workbench` |

## 흐름

```
처음 열 때
 → useTechFeedSubscription: 키워드 목록 + 내 구독 + 구독한 글 첫 20개
 → EditorArea: toTechFeedKeywordsFile(글, keywordLines) → 구독한 줄만 NewsEditor에 점으로 넘김

사용자: keywords 파일 키워드 줄 번호 옆 클릭
 → NewsEditor(#177의 breakpoints) → EditorArea: 줄 번호 → keywordId
 → useTechFeedSubscription.toggleSubscription
     구독한 키워드 → DELETE /api/tech-feeds/subscriptions/{keywordId}
     아니면       → POST /api/tech-feeds/subscriptions { word }
 → 성공: 점을 찍거나 지우고, 구독한 글을 첫 페이지부터 다시 받음
 → 실패: 점은 그대로, 오른쪽 아래 알림 (11번째면 "구독은 10개까지 할 수 있습니다.")

사용자: subscribed 파일에서 Z
 → const 구독한_글 = [ { title, content?, link, discussion?, source, date }, ... ]
 → 끝까지 스크롤하면 다음 20개
```

## 핵심 컴포넌트·함수

### `toTechFeedKeywordsFile(groups, categories, style)`

- 하는 일: 키워드 전체를 `style.toStringArrayLines`로 배열 하나로 쓰고, 카테고리 첫 키워드 앞에 같은 들여쓰기로 카테고리 주석을 끼워 넣는다. 끼워 넣으면서 키워드 줄 번호를 센다.
- 왜: 카테고리별 배열 여러 개보다 한 배열에 키워드 한 줄씩이 한눈에 보이고 점을 누를 줄이 분명하다. 배열 모양(Java `List.of`, 마지막 쉼표)은 #177의 `toStringArrayLines`를 그대로 쓴다.

```ts
bodyLines.push(keywordLine)
keywordLines.push({
  lineNumber: lineNumberOffset + bodyLines.length,
  keywordId: keyword.keywordId,
})
```

### `useTechFeedSubscription().toggleSubscription(keywordId)`

- 하는 일: 구독이면 해제, 아니면 구독. 서버가 성공이라고 답한 뒤에만 점을 바꾸고, 구독한 글을 다시 받는다.
- 왜: #177 `useKeywordFile`과 같은 규칙이다. 10개 제한도 화면에서 세지 않고 서버(409)에 맡긴다.

## 헷갈리기 쉬운 것

- **키워드 파일 글은 구독해도 바뀌지 않는다**: 구독 수("구독 중 3 / 10") 같은 바뀌는 값을 글에 넣으면, 글이 바뀔 때 Monaco가 이미 찍힌 점을 다른 줄로 옮긴다. 구독 상태는 점으로만 보인다.
- **뉴스 키워드 구독과 따로 센다**: 같은 키워드 목록을 쓰지만 구독 API와 10개 한도가 다르다 (POL-FEED-19 · 23).
- **키워드 목록도 지금은 샘플이다**: 샘플 구독 API와 keywordId를 맞추려고 샘플 목록을 쓴다. 연결할 때는 `api/news.ts`의 `getKeywordGroups()`(같은 `/api/public/keywords`)를 부른다.
- 백엔드 연결 전이라 카테고리 이름을 못 받으면 주석에 카테고리 값(`DEV`)이 보인다.

## 한계·다음 이슈

- 백엔드 `GET /api/tech-feeds/subscriptions/articles`는 지금 HN 글(`HnItemResponse`)만 준다. GeekNews 글도 주도록 바꾼 뒤 `TechFeedSubscribedArticle` 모양으로 연결한다.
- 로그인 전 화면은 아직 정하지 않았다. 지금은 샘플이라 로그인 없이 동작한다.
- 서비스 정책 POL-FEED-10(파일 위치)을 새 폴더 구조로 고쳐야 한다.

## 확인 결과

- `lint` · `typecheck` · `format:check` · `build`가 통과했다.
- TS · Java · Python · Vue 모양 모두에서 키워드 14개의 줄 번호가 실제 키워드 줄과 맞았다 (스크립트로 확인).
- 로컬 화면(React 테마)에서 처음 구독한 LLM(4번 줄)·Rust(8번 줄)에 점이 찍혀 있었고, 에이전트를 누르면 5번 줄에 점이 생기고 LLM을 누르면 4번 줄 점이 지워졌다.
- 10개를 채운 뒤 11번째를 누르면 오른쪽 아래에 "구독은 10개까지 할 수 있습니다." 알림이 뜨고 점은 찍히지 않았다.
- 터미널 `cat src/techfeed/subscribe/subscribed.tsx`에 구독한 키워드가 들어간 GeekNews·HN 글이 최신순으로 나왔다.
