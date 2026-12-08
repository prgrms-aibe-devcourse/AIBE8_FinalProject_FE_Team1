# #63 터미널에서 폴더를 이동할 수 없다 (cd·ls·cat)

- 이슈: #63 · 담당: 영서 · 작성일: 2026-12-08

## 한 줄 요약

터미널에서 탐색기와 같은 폴더 구조로 `ls`·`cd`·`cat`을 쓸 수 있다. `cat`으로 뉴스 파일을 열면 Z 없이 바로 에디터와 같은 뉴스 배열이 보인다 (와이어프레임 P-05a, 요구사항 UI-17).

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | 프롬프트에 지금 폴더 이름 (`dev@readme readme %` → `cd src/news` → `dev@readme news %`) |
| 새 훅·함수 | `fileCommands.ts` — `ls`(폴더는 파란색 + `/`), `cd`(`..`·`/`·`~`·`cd`만 치면 처음 폴더), `cat`(에디터처럼 색칠), 경로 풀기 `resolvePath` |
| 새 훅·함수 | `newsFileContent.ts` — `toNewsFileContentByPath`: 뉴스·기술 블로그·테크 피드 파일의 뉴스 배열. 에디터(Z)와 터미널 `cat`이 같이 쓴다 |
| 바뀐 것 | `terminalCommand` — 명령에 지금 폴더(`currentDirectory`)와 폴더 구조(`fileSystem`)를 넘기고, `cd` 결과로 옮긴 폴더(`nextDirectory`)를 받는다 |
| 바뀐 것 | `NewsTerminal` — 지금 폴더를 들고 있고, 프롬프트를 폴더 이름으로 그린다 |
| 바뀐 것 | `Workbench` — 터미널 폴더 구조 = 탐색기 목록(`getChildren`), 파일 내용 = 뉴스 배열 → 가짜 프로젝트 파일 → 직접 만든 파일의 저장한 내용 |
| 바뀐 것 | `EditorArea` — 뉴스 배열을 `toNewsFileContentByPath`로 만든다 (터미널과 같은 함수) |
| 새 훅·함수 | `loadAll`(뉴스)·`loadAll`(기술 블로그)·`loadAllGeekNews` — 남은 기사를 끝까지 불러온다. 터미널은 스크롤로 더 불러올 수 없어서 `cat`이 찍기 전에 부른다 |
| api | 없음. 탐색기·에디터가 받아 둔 데이터를 쓴다 |

## 흐름

```
ls                       → node_modules/  public/  src/  index.html  package.json …  (폴더는 파란색)
cd src/news              → 프롬프트 dev@readme news %
cat security.tsx         → 남은 기사를 끝까지 불러온 뒤 const 실시간_뉴스 = [...] + const 뉴스 = [...] (스크롤 안내 주석 없음)
cd ../techfeed/en; ls    → hackernews.ts
cat index.html           → 에디터에 열리는 가짜 내용 그대로
cd abc                   → cd: no such file or directory: abc
cat nope.tsx             → cat: No such file or directory: nope.tsx
cat src / cd index.html  → cat: Is a directory: src / cd: not a directory: index.html
```

## 헷갈리기 쉬운 것

- `cat`은 Z 없이 바로 뉴스를 보여 준다 (12/8 결정). 정책의 "터미널 기본 화면은 위장"과 다르지만, 터미널은 이미 찍힌 글자를 Z로 바꿀 수 없어서 와이어프레임·UI-17을 따랐다.
- 오류 문구는 와이어프레임 문구 뒤에 입력한 이름을 붙였다 (12/8 결정).
- 한글은 터미널에서 두 칸을 차지해서, `help` 설명 칸을 맞추려면 한글이 든 줄은 띄어쓰기를 줄여야 한다.

## 한계·다음 이슈

- `news ls`·`news cat` 등 `news` 명령어 정리와 `help` 줄 맞춤은 #64에서 한다.
- `grep`(지금 폴더 아래에서 검색)·`head`(제목만 훑기), 방향키로 커서 옮기기는 각각 새 이슈로 한다.
