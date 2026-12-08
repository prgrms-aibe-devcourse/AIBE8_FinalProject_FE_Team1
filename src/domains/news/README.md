# 뉴스 (`domains/news/`)

이 도메인의 내용을 둔다: 데이터 받아 오기(훅), 에디터에 보일 파일 내용 만들기, 탐색기 파일 경로, 터미널 명령어. 화면 컴포넌트는 `vscode/`에 있다. 서버 요청 함수는 `api/news.ts`에 둔다.

## 맡는 기능

- 뉴스 카테고리 9개 파일 (AI, 개발/기술, 보안, 빅테크/산업, 스타트업/투자, 경제, 주식, 기업인발언, 기타)
- 기사를 코드 모양으로 바꾸기, 같은 사건은 대표 기사 하나만
- 키워드 검색 (Command Palette, 터미널 `news grep`)
- 터미널 `news` 명령어
- 키워드 구독 (`news sub`·`news unsub`, 마이페이지), `keywords.ts`에 구독한 기사 모아 보기

## VSCode 화면에서 보이는 곳

- 탐색기 `src/news/`, 에디터, 터미널, Command Palette, `keywords.ts`
