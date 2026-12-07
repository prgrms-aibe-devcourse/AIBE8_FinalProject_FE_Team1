# README

> 회사에서는 코드를 보는 척, 사실은 오늘의 뉴스를 읽는다.

**README**는 VSCode처럼 보이는 직장인·개발자용 뉴스 웹 서비스입니다.
화면은 VSCode와 똑같이 생겼고, 에디터에는 항상 진짜 같은 코드가 떠 있습니다.
**Z 키를 누르고 있는 동안에만** 그 자리에 뉴스가 보이고, 키를 떼면 바로 코드로 돌아갑니다.

이 저장소는 화면(프론트엔드)입니다. API 서버는 [백엔드 저장소](https://github.com/prgrms-aibe-devcourse/AIBE8_FinalProject_BE_Team1)에 있습니다.

## 컨셉

| VSCode에서 보이는 것 | 실제로는 |
| --- | --- |
| 탐색기의 폴더·파일 | 뉴스 카테고리, 기술 블로그, 테크 피드(GeekNews·Hacker News), 채용공고 |
| 에디터에 열린 코드 | 파일 확장자에 맞는 위장 코드. Z 키를 누르는 동안만 기사 제목·요약이 코드·주석 모양으로 보임 |
| Command Palette | 기사 키워드 검색 (`뉴스/AI:엔비디아`처럼 경로와 키워드로) |
| 터미널 | `news ls`, `news cat`, `news grep` 같은 정해진 명령어로 뉴스 조회 |
| 상태바 | 로그인 상태, 마지막 수집 시각, 구독 키워드 새 기사 수 |
| 브라우저 탭 제목 | 뉴스 제목 대신 파일 이름 (예: `index.ts — README`) |

실제 VSCode 기능(파일 저장, Git, 익스텐션 설치 등)은 동작하지 않습니다. **동작하는 것처럼 보이기만** 합니다.

## 사용자

| 사용자 | 할 수 있는 일 |
| --- | --- |
| 비로그인 | 뉴스·기술 블로그·테크 피드·채용공고 보기, 키워드 검색, 테마 변경 |
| 로그인 (이메일 가입 또는 구글 로그인) | 비로그인 기능 + 키워드 구독, 마이페이지, 친구 |
| 관리자 (추가 기능) | 게시글 관리, 회원 관리 |

**핵심 흐름**

```
접속 → VSCode 화면 → 탐색기에서 카테고리 파일 열기 → Z 키를 누르고 기사 읽기
     → 키워드 검색(Command Palette · 터미널) → (로그인) → 키워드 구독 · keywords.ts
```

## MVP 기능

| 영역 | 기능 | 담당 |
| --- | --- | --- |
| 화면 | VSCode 화면 틀(메뉴바·탐색기·탭·에디터·터미널·상태바), 시작 화면, 패널 열고 닫기·크기 조절, OS별 창 버튼·단축키 표기, 설정 페이지, 기본 테마 3가지, 위장 코드와 Z 키 | 영서 |
| 회원·친구 | 이메일 가입·구글 로그인, 마이페이지 모달, 친구 코드로 친구 추가, 회원 탈퇴, 개인정보처리방침 | 영서 |
| 뉴스 검색 | Command Palette 검색, 터미널 명령어(`news ls` · `news cat` · `news grep`) | 영서 |
| 뉴스 | 카테고리 폴더·파일(AI, 개발/기술, 보안, 빅테크/산업, 스타트업/투자, 기타), 기사를 코드 모양으로, 언론사·원문 링크 표시, 같은 사건은 대표 기사 하나만 | 태민 |
| 키워드 구독 | 마이페이지나 `news sub` · `news unsub`로 구독, `keywords.ts`에 구독한 기사만 모아 보기 | 태민 |
| 기술 블로그 | 기술 블로그 9곳의 글을 회사별 파일로, 원문은 새 탭으로 | 현정 |
| 테크 피드·채용공고 | GeekNews·Hacker News 파일, 직군별 채용공고 폴더(신입/경력 파일, 지역 바로가기) | 지웅 |
| 기업인 발언 | 기업인 발언·주가 동향 카테고리 파일 | 미정 |

## 추가 기능 (MVP 다음)

- 채팅: AI agent 창에서 익명 전체 채팅(Codex 창), 친구와 1:1 채팅(Claude 창)
- 커뮤니티 자유게시판, 신고·제재, 관리자
- 인기 기사 순위, 월급 현황(오늘 찬 월급), AI 이슈 요약
- 미니게임: 오목 실시간 대전, 대전 디펜스, 혼자 하는 게임 점수 랭킹

## 서비스 원칙

- **비상업 서비스**입니다. 광고와 유료 기능이 없습니다.
- **기사 본문과 사진은 저장하지도 보여 주지도 않습니다.** 제목, 요약, 언론사, 원문 링크만 씁니다.
- 출처를 표시합니다: 언론사 이름과 원문 링크, "Powered by NewsData.io API", "Powered by 취업 사람인".
- 소리·알림은 기본으로 꺼져 있습니다.
- VSCode는 마이크로소프트의 상표입니다. 로고를 쓰지 않으며, **VSCode 공식 서비스가 아닙니다.**

## 저장소 구조

```
├ src/               웹 화면 코드 (React + TypeScript + Vite)
│  ├ api/            서버 요청 (axios 인스턴스, 도메인별 api 함수)
│  ├ vscode/         모든 도메인이 같이 쓰는 VSCode 모양 화면 틀
│  └ domains/        도메인별 화면 (news, member, chat, community, salary, admin …)
├ public/            그대로 복사되는 파일 (파비콘)
├ docs/              개발 규칙, 이슈 정리(docs/issues/)
└ .claude/skills/    Claude Code 스킬 (/issue-note)
```

폴더 규칙은 [docs/FRONTEND.md](docs/FRONTEND.md)를 봅니다.

## 실행

```bash
npm install
npm run dev     # http://localhost:5173
```

서버 주소(`VITE_API_BASE_URL`)는 `.env.example`을 복사해 `.env`로 만들어 넣습니다. 검사 명령어와 CI는 [docs/FRONTEND.md](docs/FRONTEND.md)에 있습니다.

## 기술 스택

| 구분 | 기술 |
| --- | --- |
| 화면 | React 19, TypeScript, Vite |
| 에디터 | Monaco Editor, Shiki (코드 색) |
| 터미널 | xterm.js |
| Command Palette | cmdk |
| 아이콘 | Codicons |
| 서버 요청 | axios |
| 검사 | oxlint, Prettier, GitHub Actions |
| 앱처럼 띄우기 | PWA (예정) |
| 백엔드 | Java 25, Spring Boot 4.2, MySQL 8.4, Redis 8 ([백엔드 저장소](https://github.com/prgrms-aibe-devcourse/AIBE8_FinalProject_BE_Team1)) |
| 배포 | AWS (예정) |

## 개발 규칙

- 코드 작성 원칙: [docs/CLEAN_CODE.md](docs/CLEAN_CODE.md)
- Git·코드 컨벤션: [docs/CONVENTION.md](docs/CONVENTION.md)
- 폴더 구조·실행·CI: [docs/FRONTEND.md](docs/FRONTEND.md)
- 이슈 정리: [docs/issues/](docs/issues/README.md) — PR마다 작성, 없으면 CI 실패
- AI 작업 원칙: [CLAUDE.md](CLAUDE.md)
