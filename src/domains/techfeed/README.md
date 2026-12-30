# 테크 피드 (`domains/techfeed/`)

이 도메인의 내용을 둔다: 데이터 받아 오기(훅), 에디터에 보일 파일 내용 만들기, 탐색기 파일 경로, 터미널 명령어. 화면 컴포넌트는 `vscode/`에 있다. 서버 요청 함수는 `api/techfeed.ts`에 둔다.

## 맡는 기능

- GeekNews 파일
- Hacker News 파일
- 키워드 구독: 키워드 파일(브레이크포인트로 구독, 최대 10개, 뉴스 구독과 따로 셈) + 구독한 글 파일 (GeekNews·HN, 최신순)

## VSCode 화면에서 보이는 곳

- 탐색기 `src/techfeed/hackernews/hackernews.tsx`, `src/techfeed/geeknews/geeknews.tsx`, 에디터 (뉴스 파일처럼 위장 코드 + Alt+X)
- 탐색기 `src/techfeed/subscription/keywords.tsx` (위장 없이 늘 보임, 줄 번호 옆 브레이크포인트로 구독/해제, 목록에 없는 단어도 직접 쓸 수 있음), `src/techfeed/subscription/subscribed.tsx` (위장 코드 + Alt+X)
