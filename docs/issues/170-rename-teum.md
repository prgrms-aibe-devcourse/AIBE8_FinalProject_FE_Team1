# #170 서비스 이름을 teum으로 변경

- 이슈: #170 · 담당: 영서 · 작성일: 2026-12-20

## 한 줄 요약

서비스 이름이 README에서 teum으로 바뀌어, 화면에 보이는 이름과 코드 안의 `readme` 이름을 `teum`으로 맞췄다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | 브라우저 탭 제목, Welcome 제목, 서비스 소개 창 제목, 게임 publisher, 약관 문구 |
| 작업 폴더 | `WORKSPACE_NAME = 'teum'` — 탐색기 맨 위 폴더, Copy Path(`~/teum/src/...`), 터미널 프롬프트(`dev@teum teum %`) |
| 바뀐 것 | 색 테마 이름 `teum-*` (`toEditorThemeName`), localStorage 앞부분 `teum.` (`useStoredState`) |
| 그 밖 | `package.json` name `teum-frontend`, `README.md`, 백엔드 설정 이름 주석(`teum.oauth2.redirect-uri`, 백엔드 #244) |

`vscode/icons/seti/`의 `readme`는 README 파일 아이콘 규칙이라 그대로 뒀다. `docs/issues/` 옛 기록도 그대로 둔다.

## 헷갈리기 쉬운 것

- localStorage 앞부분이 바뀌어서, 병합 뒤 처음 열면 저장해 둔 설정(글자 크기·색 테마·아이콘 테마·폴더 구조 테마·오목 설정 등)이 기본값으로 한 번 돌아간다. 옛 `readme.*` 값은 브라우저에 남지만 더는 읽지 않는다.
