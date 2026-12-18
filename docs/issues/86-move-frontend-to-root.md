# #86 프론트 코드가 frontend/ 폴더 한 겹 안에 들어 있다

- 이슈: #86 · 담당: 영서 · 작성일: 2026-12-07

## 한 줄 요약

`frontend/` 안의 파일을 저장소 맨 위로 옮겼다. 이제 `cd frontend` 없이 저장소 맨 위에서 `npm run dev`를 실행한다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 옮김 | `frontend/src`, `public`, `package.json`, 설정 파일(tsconfig·vite·oxlint·prettier) → 저장소 맨 위 (`git mv`라 파일 기록이 이어진다) |
| 합침 | `.gitignore` 두 개 → 하나 (백엔드·Electron 항목은 이 저장소에 없어서 뺐다) |
| 바뀐 것 | `.prettierignore` — 맨 위의 문서(`docs`, `CLAUDE.md`, `README.md`)와 `.github`·`.claude`는 검사하지 않는다. 예전처럼 코드와 설정 파일만 검사한다 |
| 바뀐 것 | CI(`frontend-ci.yml`) — `working-directory: frontend` 삭제, 캐시 경로 `package-lock.json` |
| 바뀐 것 | `CLAUDE.md`·`README.md`·`docs/FRONTEND.md`·`docs/CONVENTION.md`·`docs/CLEAN_CODE.md`의 `frontend/` 경로 |

## 헷갈리기 쉬운 것

- CI 검사 이름 `frontend check`는 그대로다. 브랜치 보호 규칙이 이 이름으로 통과 여부를 보기 때문이다.
- 이미 쓴 이슈 정리(docs/issues/)의 `frontend/` 경로는 그때 기록이라 고치지 않았다.

## 한계·다음 이슈

- 로컬에서 예전 `frontend/` 폴더에서 띄운 개발 서버는 끄고, 저장소 맨 위에서 `npm install` → `npm run dev`를 다시 해야 한다.
