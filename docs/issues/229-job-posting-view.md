# #229 채용공고 파일 화면 (지역·기술스택 필터)

- 이슈: #229 · 담당: 지웅 · 작성일: 2026-12-23

## 한 줄 요약

탐색기 `jobs/<직군>/junior.md · senior.md`를 누르면 보스 키 없이 채용공고 목록이 바로 보이고, 지역·기술스택 칩으로 거를 수 있다. 지역을 고르면 맨 위에 `## 서울 · 백엔드` 제목이 붙는다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | 탐색기 jobs 폴더 아래 직군 폴더 4개(backend·frontend·cloud·devops) × 신입(`junior.md`)·경력(`senior.md`) 파일. 파일을 열면 Monaco 대신 공고 화면 |
| 새 컴포넌트 | `JobPostingView` — 필터 도구줄(왼쪽에 고른 칩, 오른쪽 끝에 `+ Filter`) + 공고마다 `회사 • 제목`, 기술스택 칩, `Deadline: ~2027.01.15`와 구분선 |
| 새 훅·함수 | `useJobPostingFile` — 파일 하나의 공고·기술스택 목록 받기 / `filterJobRegions` — 필터 적용 / `mergeJobRegions` — 지역을 안 골랐을 때 한 목록으로 합치기 / `findJobFile`·`toJobFilePath` — 경로 ↔ 파일 |
| api | `api/job.ts` — `GET /api/public/job-postings?category=&career=`(BE #134) 모양 + `stacks`. 지금은 샘플이 답한다 |
| 바뀐 것 | 폴더 구조 테마에 `jobsFolderPath` 추가(빈 폴더 목록에서 옮김), `EditorArea`가 채용공고 파일이면 `JobPostingView`를 그림, `useExplorerTree`·`toFileKeys`에 채용공고 파일 추가 |

## 흐름

```
사용자: 탐색기에서 src/jobs/backend/junior.md 클릭
 → EditorArea(FileEditor): findJobFile로 채용공고 파일인지 확인 → JobPostingView
 → useJobPostingFile: ① getJobPostingFile(BACKEND, NEW) ② getJobStacks()   (실패하면 오류 문구)
 → filterJobRegions: 고른 지역·기술스택으로 거른다
   지역을 안 골랐으면 mergeJobRegions로 한 목록 (여러 지역에 올라온 공고는 한 번만)
 → 화면: 공고 목록. 지역을 골랐으면 지역마다 '## 서울 · 백엔드' 제목   (남는 공고가 없으면 "조건에 맞는 공고가 없습니다.")
사용자: + Filter → 지역 칩(먼저) / 아래로 스크롤 → 기술스택 칩 → 칩 클릭
 → 도구줄에 고른 칩이 생기고(× 로 빼기) 목록이 바로 바뀐다
```

## 핵심 컴포넌트·함수

### `filterJobRegions(sections, filter)`

- 하는 일: 같은 종류 안에서는 하나라도 맞으면(OR), 지역과 기술스택은 둘 다 맞아야(AND) 남긴다. 공고가 안 남은 지역 구역은 뺀다
- 왜: "서울 또는 경기"에서 "Spring 또는 Kotlin" 공고를 찾는 게 자연스러워서

```ts
.filter((s) => filter.regions.length === 0 || filter.regions.includes(s.region))
.map((s) => ({ ...s, postings: s.postings.filter((p) =>
  filter.stacks.length === 0 || p.stacks.some((st) => filter.stacks.includes(st))) }))
```

### 필터 상태는 `EditorArea`에

- 하는 일: `useState<JobFilter>`를 `EditorArea`가 들고 `JobPostingView`에 넘긴다
- 왜: 신입 ↔ 경력, 다른 직군 파일로 옮겨도 고른 칩이 남게

## 다른 사람이 쓰는 법

- 채용공고 파일 경로는 `toJobFilePath(layout.jobsFolderPath, { category, career })`로 만든다 (예: 터미널·Welcome 도움말에서 링크할 때)
- 직군·경력은 백엔드 enum으로 정해져 있어서 `/api/public/job-postings/folders`는 부르지 않는다

## 헷갈리기 쉬운 것

- 필터 창은 `mousedown`을 document에 걸어서 창 밖을 누르면 닫는다. 열려 있을 때만 걸고 닫히면 뗀다
- `useJobPostingFile`은 `isCurrent`로 늦게 온 앞 파일 응답을 버린다

## 한계·다음 이슈

- 백엔드 #134에는 기술스택이 없다. 공고 응답에 `stacks`, 기술스택 목록 API(`GET /api/public/job-postings/stacks`)가 생기면 `api/job.ts`의 두 함수 안만 `apiClient` 호출로 바꾼다
- 샘플은 직군마다 48개(회사 24곳 × 2개)를 규칙으로 만든다. 회사 이름은 지어낸 이름이고, 링크는 사람인 검색 주소다
- 터미널 `cat`으로 채용공고 파일을 볼 수는 없다
