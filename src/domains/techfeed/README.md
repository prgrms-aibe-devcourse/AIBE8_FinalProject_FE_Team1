# 테크 피드 (`domains/techfeed/`)

이 도메인의 내용을 둔다: 데이터 받아 오기(훅), 에디터에 보일 파일 내용 만들기, 탐색기 파일 경로, 터미널 명령어. 화면 컴포넌트는 `vscode/`에 있다. 서버 요청 함수는 `api/techfeed.ts`에 둔다.

## 맡는 기능

- GeekNews 파일
- Hacker News 파일

## VSCode 화면에서 보이는 곳

- 탐색기 `src/techfeed/ko/geeknews.ts`, `src/techfeed/en/hackernews.ts`, 에디터 (뉴스 파일처럼 위장 코드 + Z 키)
