# #60 커뮤니티 글을 볼 파일이 없다 (GeekNews·Hacker News)

- 이슈: #60 · 담당: 영서 · 작성일: 2026-12-08

## 한 줄 요약

탐색기 `src/techfeed/ko/geeknews.ts`·`src/techfeed/en/hackernews.ts`가 생겼다. 평소엔 위장 코드, Z를 누르는 동안만 테크 피드 글이 코드 모양으로 보인다 (와이어프레임 P-03b, 요구사항 FEED-01~03).

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | 탐색기 `src/techfeed/ko/geeknews.ts`·`src/techfeed/en/hackernews.ts`, 경로 표시줄 끝 `긱뉴스` / `인기글` |
| api | `api/techFeed.ts` — `getGeekNewsArticles(cursor)` 20개씩, `getHackerNewsTop()` 인기글 10개, `getHackerNewsLatest()` 최신글 30개. 지금은 샘플 데이터가 답한다 |
| 새 훅·함수 | `useTechFeed` — GeekNews 첫 20개와 HN 인기글·최신글을 같이 받고, `loadMoreGeekNews`로 GeekNews 다음 20개를 이어 붙인다 |
| 새 훅·함수 | `toGeekNewsFileContent`, `toHackerNewsFileContent` — 글을 `const 긱뉴스 = [...]`, `const 인기글 = [...]` + `const 최신글 = [...]`로 |
| 바뀐 것 | `EditorArea` — 테크 피드 파일도 위장 코드 + Z, GeekNews만 끝까지 스크롤하면 더 불러오기 |
| 바뀐 것 | `Workbench` — 테크 피드 파일에서도 Z 키, 불러오기 실패는 상태바 "Failed to load news"에 같이 |
| 바뀐 것 | `useExplorerTree` — 두 파일을 처음부터 있는 파일로 (이름 바꾸기·삭제 막힘) |

## 흐름

```
화면 열림 → useTechFeed → getGeekNewsArticles() 첫 20개 + getHackerNewsTop() 10개 + getHackerNewsLatest() 30개
탐색기 geeknews.ts 클릭 → 위장 코드 (GeeknewsDashboard)
Z 누르는 동안 → toGeekNewsFileContent → const 긱뉴스 = [ { title, content, link, source, date }, ... ]
끝까지 스크롤 → loadMoreGeekNews → 다음 20개 (샘플은 30개라 20 → 30)
hackernews.ts → const 인기글 = [ { title, link, discussion, source, date } ] + const 최신글 = [...]
```

## 핵심 컴포넌트·함수

### `toHackerNewsFileContent(hackerNews)`

- 하는 일: 인기글·최신글 두 블록을 만든다. HN 글은 요약이 없고 `discussion`(토론 링크)이 있다.
- 왜: 서비스 정책 POL-FEED-11·12. 원문이 없는 글(Ask HN)은 `link`가 곧 토론 링크라 `discussion` 줄을 빼서 링크를 한 번만 보여 준다.

## 헷갈리기 쉬운 것

- 문서끼리 달랐던 것을 12/8에 정했다 (테크 피드 문서 정리): 폴더는 `src/techfeed/ko·en/`, HN은 인기글 10 + 최신글 30 두 블록, HN API는 `/hacker-news/top`·`/hacker-news/latest` 두 개, 같은 글은 두 블록에 모두 보인다.
- 필드 이름은 API 응답 `link`·`discussionLink`, 화면 파일 `link`·`discussion` (12/8 결정).
- 링크는 #59처럼 Monaco가 알아보고 Cmd(Ctrl)+클릭하면 새 탭으로 연다.

## 한계·다음 이슈

- 실제 서버 연결은 #98 (`api/techFeed.ts` 함수 안만 바꾼다).
- 테크 피드 구독(브레이크포인트로 구독, 12/8 결정)은 별도 이슈로 한다.
