# 미니게임 (`domains/game/`)

이 도메인의 내용을 둔다: 데이터 받아 오기(훅), 에디터에 보일 파일 내용 만들기, 탐색기 파일 경로, 터미널 명령어. 화면 컴포넌트는 `vscode/`에 있다. 서버 요청 함수는 `api/game.ts`에 둔다.

## 맡는 기능

- 오목 실시간 대전(랜덤 매칭 · 친구 초대 · AI 연습), 천년의 대장간
- 혼자 하는 게임(HTTP 상태 코드 · 포트 번호 퀴즈, 지뢰찾기)과 내 최고 기록 (랭킹 없음) — `arcade/` 폴더

## VSCode 화면에서 보이는 곳

- Extensions 패널에서 게임을 누르면 바로 웹 페이지 탭에 게임 화면 (설치 단계 없음, 비로그인도 가능)
- 웹 페이지 탭의 창 모드 버튼 → 화면 오른쪽 아래 작은 창
- 게임 목록은 `games.ts`
- 천년의 대장간은 `forge/` 폴더 (forge/README.md)
- 혼자 하는 게임은 `arcade/` 폴더. 화면은 `vscode/QuizScreen`(두 퀴즈가 같이 씀) · `vscode/MinesweeperScreen` · `vscode/ArcadeRecordCard`
