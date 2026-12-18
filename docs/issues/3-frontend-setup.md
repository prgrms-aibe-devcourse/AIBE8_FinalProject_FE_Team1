# #3 프론트엔드 프로젝트 생성과 코드 검사 설정

- 이슈: #3 · 담당: 영서 · 작성일: 2026-12-04

## 한 줄 요약

`frontend/`에 React + TypeScript + Vite 프로젝트를 만들고, 첫 코드부터 규칙을 지키도록 타입·린트·포맷 검사 명령을 붙였다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 프로젝트 | `frontend/` — create-vite 9.4.0 `react-ts` 템플릿. 첫 커밋은 템플릿 그대로 |
| 린트 | `.oxlintrc.json` — `any`, `@ts-ignore`, 안 쓰는 변수, `console.log`, `src/api/` 밖의 `fetch` 금지 |
| 포맷 | `.prettierrc` — 세미콜론 없음, 작은따옴표 |
| 타입 | `tsconfig.app.json` — `"strict": true` 명시 |
| 명령 | `package.json` — `typecheck`, `format`, `format:check` 추가 |
| 정리 | 템플릿 예제(로고, 카운터, 예제 CSS, 템플릿 README) 삭제. 페이지 제목 `README`, 언어 `ko` |
| 바뀐 것 | `CLAUDE.md` — ESLint → oxlint, `npm run format` 추가 |

## 흐름

설정 이슈라서 **처음 받은 사람이 실행하는 순서**로 적는다.

```
cd frontend && npm install
 → npm run dev           화면 띄우기 (http://localhost:5173)
 → 코드 작성
 → npm run lint          oxlint: 금지 코드가 있으면 error, 종료 코드 1
 → npm run typecheck     tsc -b: 타입이 틀리면 실패
 → npm run format        Prettier로 코드 모양 자동 정리 (확인만: format:check)
 → npm run build         tsc -b && vite build: 배포할 파일이 만들어지는지
 → 커밋·PR               (지금은 PR마다 CI가 위 4가지를 자동 실행 — #31에서 바뀜)
```

## 핵심 설정

### `.oxlintrc.json` — 금지 코드 규칙

- 하는 일: oxlint(ESLint와 같은 일을 하는 더 빠른 검사 도구)로 금지 코드 5가지를 error로 막는다.
- 왜 oxlint: 이슈 완료 조건은 ESLint였지만, 최신 Vite 템플릿이 oxlint를 기본으로 넣어서 그대로 썼다.
- 왜 문서 대신 린트: 「AI 슬롭 방지: 문서보다 자동 검사」(이슈 본문)

```json
"eslint/no-restricted-globals": ["error", { "name": "fetch", "message": "API 호출은 src/api/ 폴더의 함수로만 한다." }]
// overrides: "files": ["src/api/**"] 에서는 이 규칙을 끈다
```

- `fetch` 규칙: API 호출을 `api/` 한 곳에 모으려고 (CONVENTION.md Frontend 규칙). 지금은 `api/client.ts`의 axios `apiClient`를 쓴다 (#25에서 바뀜).

### `tsconfig.app.json` — `"strict": true`

- 하는 일: `null`·`undefined` 확인을 빼먹으면 타입 오류로 잡는다.
- 왜 명시: TypeScript 7은 기본값이 이미 strict다. 그래도 적어 둔 이유: 기본값에 기대지 않고 파일만 봐도 strict인 걸 알 수 있게.

### `.prettierrc`

- 하는 일: 누가 짜도 따옴표·세미콜론·줄바꿈 모양이 같게 맞춘다.
- 왜 세미콜론 없음·작은따옴표: 템플릿 코드 모양에 맞췄다.

## 다른 사람이 쓰는 법

- 프론트 작업 전에 `cd frontend && npm install`
- 커밋 전에 `npm run lint`, `npm run typecheck`, `npm run format`
- 린트가 실패하면 규칙을 끄지 말고 코드를 고친다 (CLAUDE.md 「문제를 고칠 때」).

## 헷갈리기 쉬운 것

- **`typecheck`와 `build`의 차이**: 둘 다 `tsc -b`로 타입을 보지만, `build`는 이어서 `vite build`로 배포 파일(`dist/`)까지 만든다.
- **`format` vs `format:check`**: `format`은 파일을 고치고, `format:check`는 고치지 않고 다른 곳만 알려 준다 (CI용).

## 한계·다음 이슈

- `fetch` 규칙은 전역 `fetch`만 막는다. `api/` 밖에서 axios를 import하는 것은 린트로 막히지 않고 리뷰로 본다.
- 다음: #4 VSCode 모양 화면
