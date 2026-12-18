# #55 기사 형식이 정해진 API 모양과 다르다

- 이슈: #55 · 담당: 영서 · 작성일: 2026-12-07

## 한 줄 요약

기사가 API 명세서(`NewsResponse`)·서비스 정책(NEWS-P06)과 같은 `{ id, title, content, link, source, date }` 모양이 되고, 뉴스 파일은 `// AI — 실시간 뉴스 …` 주석과 `const 실시간_뉴스 = [...]`로 보인다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| api | `NewsArticle` — `id`(화면에 안 보임, 목록 key), `date`(발행 시각) 추가. `link`가 배열이 아닌 문자열 |
| api | `NewsCategory` — API 명세서 NEWS-01처럼 `category`(서버 값)·`name`(화면 이름) 추가 |
| 바뀐 것 | `toNewsFileContent` — 첫 줄 주석 + `const 실시간_뉴스 = [`, 필드 `title·content·link·source·date` |
| 바뀐 것 | `REALTIME_NEWS_VARIABLE_NAME` — 경로 표시줄 끝도 `실시간_뉴스` |
| 바뀐 것 | `newsCommands` — `news cat`이 언론사 옆에 발행 시각도 보여 준다 |
| 바뀐 것 | `sampleNews` — 언론사 이투데이·TechCrunch, id·발행 시각은 `numberArticles`가 붙인다 |

## 흐름

```
getNewsCategories() → [{ category: 'AI', name: 'AI', fileName: 'ai.tsx', articles: [{ id, title, content, link, source, date }] }]
 → toNewsFileContent: "// AI — 실시간 뉴스 (이투데이 · TechCrunch) · 최신순" + "const 실시간_뉴스 = [...]" (id는 빼고)
 → 에디터·Command Palette 검색·터미널 news 명령어가 같은 기사 목록을 쓴다
```

## 왜 이 모양인가

- 요구사항 명세서·와이어프레임은 `title·summary·url·press`였고, API 명세서·서비스 정책(확정)은 `title·content·link·source·date`였다. 확정된 쪽(API·정책)으로 맞추고 요구사항 명세서·와이어프레임 글을 고쳤다.

## 헷갈리기 쉬운 것

- `sampleNews.ts`에서 카운터를 `let`으로 파일 아래쪽에 두면, 위쪽 배열이 만들어질 때 아직 값이 없어 화면이 깨진다(TypeScript 검사로는 안 잡힌다). 그래서 목록을 다 만든 뒤 `numberArticles`가 번호를 붙인다.

## 한계·다음 이슈

- 카테고리 수: 화면은 와이어프레임대로 9개, API 명세서 NEWS-01은 6개(경제·주식·기업인발언 없음). 태민님과 확인 필요.
- 파일 확장자: API 명세서 예시는 `ai.ts`, 화면은 `ai.tsx` (API 명세서 「정해야 할 것 2번」).
- 아래쪽 `뉴스` 블록(NewsData.io, "Powered by NewsData.io API")은 #57에서 만든다.
- 파일을 열면 뉴스가 바로 보인다 → #56(위장 코드 + Z 키)
