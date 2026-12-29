# #276 채용공고 화면을 직무 10개 구조와 실제 API로 바꾸기

- 이슈: #276 · 담당: 지웅 · 작성일: 2026-12-28

## 한 줄 요약

채용공고를 직무 파일 10개로 나누고, 샘플 대신 백엔드에서 받은 실제 공고를 보여 준다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | 탐색기 `jobs/dev/`와 `jobs/etc/`에 직무 파일이 5개씩 보인다. `junior.md`, `senior.md`는 없앴다 |
| api | `GET /api/public/job-postings?category=BACKEND` — 직무 파일 하나의 공고 |
| api | `GET /api/public/job-postings/stacks` — 기술스택 필터에 보여 줄 이름 |
| 바뀐 것 | `jobFiles.ts` — 직무 10개의 폴더·파일 이름 |
| 바뀐 것 | `JobPostingView` — 개발 직무에서만 기술스택 필터를 보여 준다 |
| 지운 것 | `sampleJobPostings.ts`, `JobCareer` |

## 흐름

```
사용자: 탐색기에서 jobs/dev/backend.md 클릭
 → EditorArea: findJobCategory(경로)로 직무(BACKEND)를 찾는다
 → JobPostingView (컴포넌트)
 → useJobPostingFile (훅): 공고와 기술스택 목록을 함께 받는다
 → api/job.ts: GET /api/public/job-postings, /stacks   (실패하면 서버의 안내 문장을 보여 준다)
 → 화면: 필터에 맞는 공고 목록                          (없으면 "조건에 맞는 공고가 없습니다.")
```

## 핵심 컴포넌트·함수

### `JobPostingView`

- 하는 일: 고른 필터로 공고를 걸러 그린다.
- 왜: 디자인·영업 같은 공고에는 기술스택이 없다. 백엔드에서 고른 Kotlin을 그대로 적용하면 디자인 파일이 비어 보여서, 개발 직무가 아니면 기술스택으로 거르지 않는다.

```tsx
const hasStacks = isDevelopmentJob(category)
const appliedFilter = hasStacks ? filter : { ...filter, stacks: [] }
```

### `JOB_FILES` (`jobFiles.ts`)

- 하는 일: 직무마다 화면 이름, 폴더 이름, 파일 이름을 적어 둔다.
- 왜: 폴더 목록 API를 부르면 응답이 올 때까지 폴더가 비어 보인다. 직무는 정해져 있어 코드에 둔다. 대신 직무가 바뀌면 백엔드 `JobCategory`와 함께 고쳐야 한다.

## 헷갈리기 쉬운 것

- `<JobPostingView key={jobCategory} />`: `key`가 바뀌면 React가 컴포넌트를 새로 만든다. 다른 직무로 갈 때 앞 직무의 공고가 잠깐 남아 보이지 않게 한다.

## 한계·다음 이슈

- 백엔드 #391이 배포되고 수집 출처가 등록되어야 공고가 나온다.
- 신입 공고만 따로 볼 수 없다. 신입 공고가 많아지면 필터 칩으로 더한다.
- README와 서비스 정책 문서의 "Powered by 취업 사람인" 문구는 팀과 정한 뒤 고친다.
