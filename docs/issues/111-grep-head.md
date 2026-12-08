# #111 터미널에서 지금 폴더의 기사를 찾거나 제목만 훑어볼 수 없다 (grep·head)

- 이슈: #111 · 담당: 영서 · 작성일: 2026-12-08

## 한 줄 요약

터미널에서 `grep <키워드> [경로]`로 지금 폴더 아래 기사의 제목·요약을 찾고, `head <파일>`로 기사 제목만 10개 훑어볼 수 있다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 새 훅·함수 | `fileCommands.ts` — `grep`: 지금 폴더(또는 경로) 아래 모든 뉴스 파일에서 찾는다. 결과는 `파일:줄번호  글` 한 줄씩, 키워드는 빨간 굵은 글씨 |
| 새 훅·함수 | `fileCommands.ts` — `head`: 뉴스 파일은 기사 제목만 10개(번호 붙여서), 뉴스가 아닌 파일은 진짜 head처럼 앞 10줄 |
| 바뀐 것 | `TerminalFileSystem.readLoadedNewsFile` — 지금까지 불러온 뉴스 배열만 읽는다 (grep·head는 서버에 더 묻지 않음) |
| 바뀐 것 | `help`에 `head`·`grep` 추가 |
| api | 없음. 화면에 받아 둔 기사에서 찾는다 |

## 흐름

```
dev@readme news % grep 출시
ai.tsx:11  [샘플] 오픈AI, 기업용 에이전트 기능 정식 출시
dev.tsx:4  [샘플] 자바 새 버전 정식 출시, 가상 스레드 성능 개선

dev@readme readme % grep SQLite                → src/techfeed/ko/geeknews.ts:4 … (처음 폴더면 전체에서)
dev@readme readme % grep 자바 src/news/dev.tsx  → 그 파일에서만
grep zzzz                                      → grep: 'zzzz'가 들어간 기사가 없습니다

dev@readme news % head ai.tsx
  1  [샘플] 엔비디아, 차세대 AI 칩 공개… 추론 속도 2배
  …
 10  [샘플] AI 업계 소식 7
```

## 헷갈리기 쉬운 것

- `grep`은 화면에 받아 둔 기사에서, `news grep`(#64)은 서버에서 기간 전체를 찾는다. 같은 키워드라도 결과 수가 다를 수 있다.
- 마지막 단어가 있는 파일·폴더 이름이면 경로로 본다. `grep 엔비디아 ai.tsx`의 `ai.tsx`는 경로, `grep 차세대 칩`은 키워드 두 단어.
- 결과 경로는 지금 폴더 기준이다 (`news`에서는 `ai.tsx`, 처음 폴더에서는 `src/news/ai.tsx`).
- `head`는 문서에 없던 기능이다 (12/8 결정).

## 한계·다음 이슈

- 터미널은 처음 한 번만 만들어져서, 개발 중 코드를 고친 뒤에는 새로고침해야 바뀐 명령어가 반영된다 (실제 서비스와는 관계없음).
