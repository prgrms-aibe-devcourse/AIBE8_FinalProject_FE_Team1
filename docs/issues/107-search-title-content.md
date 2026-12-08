# #107 키워드 검색이 링크·출처·날짜 줄까지 찾는다

- 이슈: #107 · 담당: 영서 · 작성일: 2026-12-08

## 한 줄 요약

Command Palette와 사이드바 Search가 기사의 제목(`title:`)·요약(`content:`) 줄에서만 찾고, Command Palette 결과 오른쪽에 전체 경로(`src/news/ai.tsx · Ln 4`)가 보인다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 바뀐 것 | `searchNewsLines` — `title:`·`content:` 줄의 값 안에서만 찾는다. 링크·출처·날짜 줄과 주석은 찾지 않는다 (요구사항 KEYWORD-01) |
| 바뀐 것 | `CommandPalette` — 결과 오른쪽을 파일 이름 대신 전체 경로로 (와이어프레임 P-04 그림) |

## 흐름

```
example 입력 → 전에는 link 줄이 모두 걸림 → 이제 No matching results
news/ai:AI → 전에는 주소에 /ai/가 든 link 줄도 걸림 → 이제 title·content 줄 37개만
```

## 헷갈리기 쉬운 것

- 값 앞부분(`title: `)은 빼고 찾는다. 그래서 `title`을 검색해도 모든 제목 줄이 걸리지 않는다.
- Command Palette와 사이드바 Search는 같은 함수를 써서 한 번에 같이 바뀐다.
