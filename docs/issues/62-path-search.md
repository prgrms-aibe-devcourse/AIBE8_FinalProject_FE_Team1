# #62 Command Palette에서 경로로 파일을 찾을 수 없다 (news/ai:키워드)

- 이슈: #62 · 담당: 영서 · 작성일: 2026-12-08

## 한 줄 요약

Command Palette에 `news/ai`를 치면 파일 후보가 뜨고, Enter로 파일을 열면 입력창에 `news/ai:`가 남아 `news/ai:엔비디아`처럼 그 파일 안에서만 찾을 수 있다 (와이어프레임 P-04, 요구사항 KEYWORD-02).

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | Command Palette 입력이 `/`를 포함하면 경로 후보(`news/security` · 보안 …), `경로:키워드`면 그 파일의 줄만 |
| 새 훅·함수 | `parseNewsSearchQuery` — 입력을 경로와 키워드로 나눈다 (`news/ai:엔비디아` → `news/ai` + `엔비디아`) |
| 새 훅·함수 | `toNewsSearchPath` — 카테고리의 검색 경로(`news/ai`). 확장자는 폴더 구조 테마마다 달라질 수 있어 뺀다 |
| 새 훅·함수 | `findPathCandidates`(앞부분이 맞는 후보), `findPathCategories`(딱 맞는 파일) |
| 바뀐 것 | `CommandPalette` — 경로 후보를 고르면 파일만 열고 창은 닫지 않는다 (`onOpenFileKeepingPalette`) |
| api | 없음. 검색은 화면에 받아 둔 기사에서 찾는다 |

## 흐름

```
⌘P 또는 위쪽 검색창 → news/s 입력 → 후보 news/security · news/startup · news/stock
news/ai Enter → ai.tsx 열림, 입력창에 news/ai: 가 남음
news/ai:엔비디아 → ai.tsx 안에서 키워드가 든 줄만 (오른쪽에 파일 · 줄 번호)
줄 선택 → 그 줄로 이동·강조, 찾기 창 1 of N (Z: Hold면 Z를 눌러야 뉴스가 보임)
경로가 없는 파일(news/zzz:AI) → No matching results
```

## 헷갈리기 쉬운 것

- 경로인지 키워드인지는 `/`가 있는지로만 나눈다. `엔비디아`는 모든 뉴스 파일에서, `news/ai:엔비디아`는 AI 파일에서만 찾는다.
- 검색은 서버 API가 아니라 화면에서 한다 (12/8 결정). 결과가 에디터 줄 번호라서 에디터에 보이는 글과 똑같은 글에서 찾아야 한다. 와이어프레임의 호출 API 가안(`/api/news/search`)은 쓰지 않는다.
- 요구사항·그림에는 옛 한글 경로(`뉴스/AI`)가 남아 있지만, 12/7 결정대로 영어 경로(`news/ai`)를 쓴다.

## 한계·다음 이슈

- 경로 후보는 뉴스 파일만 나온다. 기술 블로그는 검색에서 빼기로 정했고(POL-BLOG-13), 테크 피드는 아직 정하지 않았다(POL-FEED-22).
