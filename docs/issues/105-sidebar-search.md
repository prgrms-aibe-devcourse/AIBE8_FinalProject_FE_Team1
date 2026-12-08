# #105 사이드바 Search에서 기사를 검색할 수 없다

- 이슈: #105 · 담당: 영서 · 작성일: 2026-12-08

## 한 줄 요약

왼쪽 돋보기(Search)에 검색어를 치면 VSCode 검색처럼 결과가 파일별로 묶여 보이고, 줄을 누르면 그 줄로 이동한다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | 사이드바 Search: 검색 칸(Aa·ab·.* 버튼은 모양만), Replace 칸(모양만), `N results in M files`, 파일별 결과와 개수 배지 |
| 새 컴포넌트 | `SearchView` — 검색어로 찾은 줄을 파일별로 묶어 보여 준다. 파일 줄을 누르면 접고 펼친다 |
| 바뀐 것 | `searchNewsLines`에 `maxCount`를 더했다. Command Palette는 50줄까지, 사이드바는 전부 |
| 바뀐 것 | `news/ai:키워드` — Command Palette와 같은 `parseNewsSearchQuery`로 그 파일에서만 찾는다 (#62) |
| 바뀐 것 | `SideBar` — Search 화면 자리에 `SearchView`를 넣는다 (나머지 화면은 그대로 모양만) |
| 바뀐 것 | `Workbench` — 검색어를 들고 있어서 다른 사이드바 화면에 갔다 와도 남는다. 줄을 누르면 Command Palette와 같은 `revealSearchMatch`로 이동 |
| api | 없음. Command Palette처럼 화면에 받아 둔 기사에서 찾는다 |

## 흐름

```
돋보기 클릭 → 검색 칸에 '출시' → 2 results in 2 files
 ▾ ai.tsx  src/news      1   …기업용 에이전트 기능 정식 출시",
 ▾ dev.tsx src/news      1   [샘플] 자바 새 버전 정식 출시, …
줄 클릭 → ai.tsx 11번 줄로 이동·강조, 찾기 창 1 of 1
결과 없음 → No results found.
```

## 헷갈리기 쉬운 것

- 검색어가 줄 뒤쪽에 있으면 앞을 `…`로 줄여서 검색어가 잘리지 않게 보여 준다 (VSCode와 같은 방식).
- 검색어 강조는 대소문자를 가리지 않는다. 같은 줄에 여러 번 나오면 모두 강조한다.

## 한계·다음 이슈

- Aa·ab·.* 버튼과 Replace는 모양만 있다 (뉴스는 읽기 전용).
