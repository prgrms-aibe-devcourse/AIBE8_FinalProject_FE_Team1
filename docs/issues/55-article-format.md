# #55 기사 형식이 와이어프레임과 다르다 (title·summary·url·press)

- 이슈: #55 · 담당: 영서 · 작성일: 2026-12-07

## 한 줄 요약

기사가 `{ title, summary, url, press }` 모양이 되고, 뉴스 파일은 `// AI — 실시간 뉴스 …` 주석과 `const 실시간_뉴스 = [...]`로 보인다 (와이어프레임 P-02b).

## 한 일

| 종류 | 내용 |
| --- | --- |
| api | `NewsArticle` — `content·link·source` → `summary·url·press` (`url`은 배열이 아닌 문자열) |
| api | `NewsCategory` — 화면에 보일 카테고리 이름 `name`(예: AI, 개발기술) 추가 |
| 바뀐 것 | `toNewsFileContent` — 첫 줄 주석 + `const 실시간_뉴스 = [` |
| 바뀐 것 | `REALTIME_NEWS_VARIABLE_NAME` — 경로 표시줄 끝도 `실시간_뉴스` |
| 바뀐 것 | `newsCommands` — `news cat`·`news grep`이 새 필드를 쓴다 |
| 바뀐 것 | `sampleNews` — 언론사를 이투데이·TechCrunch로 (실시간 블록 출처) |

## 흐름

```
getNewsCategories() → [{ name: 'AI', fileName: 'ai.tsx', articles: [{ title, summary, url, press }] }]
 → toNewsFileContent: "// AI — 실시간 뉴스 (이투데이 · TechCrunch) · 최신순" + "const 실시간_뉴스 = [...]"
 → 에디터·Command Palette 검색·터미널 news 명령어가 같은 기사 목록을 쓴다
```

## 다른 사람이 쓰는 법

- 백엔드 뉴스 API 응답을 붙일 때 `api/news.ts`의 `NewsArticle` 모양(title·summary·url·press)에 맞춘다.

## 한계·다음 이슈

- 아래쪽 `뉴스` 블록(NewsData.io, "Powered by NewsData.io API")은 실시간 기사를 다 불러온 뒤 붙으므로 #57(스크롤하면 20개씩 더)에서 만든다.
- 파일을 열면 뉴스가 바로 보인다 → #56(위장 코드 + Z 키)
