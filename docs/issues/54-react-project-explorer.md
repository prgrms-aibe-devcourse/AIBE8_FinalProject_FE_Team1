# #54 탐색기가 React 프로젝트 모양이 아니다 (카테고리 폴더 구조)

- 이슈: #54 · 담당: 영서 · 작성일: 2026-12-07

## 한 줄 요약

탐색기가 평범한 React(Vite) 프로젝트처럼 보이고, 뉴스는 `src/news/ai.tsx`처럼 카테고리 9개 파일로 나뉜다 (와이어프레임 P-01 ③, P-02 a-1~3).

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | 탐색기: `node_modules/ public/ src/`, `index.html`·`package.json`·`README.md`·`tsconfig.json`·`vite.config.ts`, `src/App.tsx`·`index.css`·`main.tsx` |
| 화면 | `src/news/` 안에 `ai`·`dev`·`security`·`bigtech`·`startup`·`economy`·`stock`·`ceo`·`etc` `.tsx` (AI·개발기술·보안·빅테크산업·스타트업투자·경제·주식·기업인발언·기타), `src/tech-blog·community·jobs/` 빈 폴더 |
| 화면 | 워크스페이스 이름 `news` → `readme` (탐색기 맨 위, 타이틀바 검색창, 터미널 프롬프트, Welcome Recent 경로) |
| 새 파일 | `vscode/workspaceFiles.ts` — 가짜 프로젝트 폴더·파일 목록과 내용 |
| 바뀐 것 | `newsFiles.ts` — 뉴스 폴더 `src` → `src/news` |
| 바뀐 것 | `sampleNews.ts` — 샘플 카테고리 5개(사회·IT…) → 와이어프레임 9개 |
| 바뀐 것 | `useExplorerTree` — 프로젝트 폴더·파일도 처음부터 보이고, 이름 바꾸기·삭제 막음 |
| 바뀐 것 | `EditorArea` — 프로젝트 파일(`package.json` 등)은 가짜 코드를 읽기 전용으로 |

## 흐름

```
화면 열림
 → useExplorerTree: PROJECT_NODES(workspaceFiles.ts) + 뉴스 파일(src/news/*.tsx) + 사용자가 만든 파일
 → ExplorerView: src, src/news를 펼친 채로 시작
 → 파일 클릭 → EditorArea: 뉴스면 기사 배열, 프로젝트 파일이면 가짜 코드 (둘 다 읽기 전용)
```

## 왜 영어 이름인가

- 와이어프레임은 한글(`src/뉴스/AI.tsx`)이었지만 영어로 바꿨다. 실제 React 프로젝트처럼 보여 덜 들키고, 터미널 `cd src/news`·경로 검색 `news/ai:키워드`를 한영 전환 없이 칠 수 있다. 노션 와이어프레임도 같이 고쳤다.

## 다른 사람이 쓰는 법

- 기술블로그·커뮤니티·채용공고(#59·#60·#61) 파일은 `src/tech-blog/` 같은 폴더 안에 넣는다. 폴더는 `workspaceFiles.ts`의 `PROJECT_FOLDER_PATHS`에 이미 있다.

## 한계·다음 이슈

- 기사 형식은 아직 `title·content·link·source`다 → #55
- 파일을 열면 뉴스가 바로 보인다 (위장 코드 + Z 키는 #56)
- `node_modules`·`public`은 펼쳐도 비어 있다.
