# teum

> AI에게 작업을 맡기고 기다리는 잠깐의 시간 동안 자연스럽게 오늘의 개발 소식을 보며 리프레시할 수 있는 위장 서비스

**teum**은 VSCode처럼 보이는 직장인·개발자용 뉴스 웹 서비스입니다.

화면은 VSCode와 똑같이 생겼고, 에디터에는 항상 진짜 같은 코드가 떠 있습니다.

**Alt+X(맥은 ⌥X)를 누르고 있는 동안에만** 그 자리에 뉴스가 보이고, 키를 떼면 바로 코드로 돌아갑니다.

API 서버 설명은 [백엔드 저장소](https://github.com/prgrms-aibe-devcourse/AIBE8_FinalProject_BE_Team1)에 있습니다.

이 저장소는 **화면(프론트엔드)**입니다. VSCode 모양 화면 틀 위에 서버에서 받은 뉴스·기술 블로그·테크 피드·채용공고를 코드처럼 보여 줍니다.

## 이용 방법

> 개발자가 아니라면 → **[비개발자용 안내 (README-easy.md)](README-easy.md)**

접속할 때마다 에디터에 같은 내용의 **`Welcome.md` 사용 가이드**가 열립니다. 다시 보려면 메뉴 **Help → Welcome (도움말)**, 비개발자용은 **Help → Welcome (비개발자용)** 을 누릅니다.

### 빠른 시작 — 이것만 알면 됩니다

1. 왼쪽 **탐색기**에서 뉴스 파일을 엽니다. 예) `src/news/ai.tsx`
2. 에디터에는 진짜 같은 코드만 보입니다. **고장이 아니라 위장 화면입니다.**
3. **뉴스 보기 키를 누르고 있는 동안** 그 자리에 뉴스가 보입니다. 키를 떼면 바로 코드로 돌아갑니다.

| | Mac | Windows |
| --- | --- | --- |
| 뉴스 보기 (누르고 있기) | `⌥X` (Option + X) | `Alt+X` |

- 상태바 `Alt+X: Hold`를 누르면 `Alt+X: Toggle`(한 번 누르면 켜고 다시 누르면 끔)로 바뀝니다.
- 원문은 기사의 `link` 주소를 `⌘`(Windows `Ctrl`)을 누른 채 클릭하면 새 탭으로 열립니다.
- 위장 코드는 그 자리에서 고칠 수 있고, 저장하지 않아 새로고침하면 원래대로 돌아갑니다.

### 폴더 구조 — 어떤 파일에서 무엇을 보나요

기본 테마(React) 기준입니다. 설정에서 폴더 구조 테마를 바꾸면 경로와 확장자가 달라집니다 (예: Spring은 `src/main/java/com/dashboard/news/Ai.java`).

```
src/
├── news/                      뉴스
│   ├── ai.tsx                 AI 소식
│   ├── dev.tsx                개발 · 기술
│   ├── security.tsx           보안
│   ├── bigtech.tsx            빅테크 · 산업
│   ├── startup.tsx            스타트업 · 투자
│   ├── etc.tsx                기타
│   └── subscription/          뉴스 키워드 구독 (로그인 필요)
│       ├── keywords.tsx       관심 키워드 고르기 (목록에 없는 단어도 직접 쓸 수 있음)
│       └── subscribed.tsx     구독한 키워드의 뉴스만 모아 보기
├── tech-blog/                 기술 블로그 · 회사마다 파일 하나
│   ├── toss.tsx               토스
│   ├── kakao.tsx              카카오
│   └── … 외 6개               카카오페이 · LY · 뱅크샐러드 · 버즈빌 · 올리브영 · 인프랩
└── techfeed/                  테크 피드 · 개발 커뮤니티 글
    ├── geeknews/geeknews.tsx       GeekNews 글
    ├── hackernews/hackernews.tsx   Hacker News 글
    └── subscription/          테크 피드 키워드 구독
        ├── keywords.tsx       관심 키워드 고르기 (목록에 없는 단어도 직접 쓸 수 있음)
        └── subscribed.tsx     구독한 키워드의 글만 모아 보기
```

### 단축키

Mac의 ⌘(Command)는 Windows의 Ctrl, Mac의 ⌥(Option)는 Windows의 Alt입니다.

| 하는 일 | Mac | Windows |
| --- | --- | --- |
| **뉴스 보기 (누르고 있는 동안)** | `⌥X` | `Alt+X` |
| 파일 · 기사 검색 | `⌘P` | `Ctrl+P` |
| 왼쪽 사이드바 열기/닫기 | `⌘B` | `Ctrl+B` |
| 터미널 열기/닫기 | `⌘J` | `Ctrl+J` |
| AI agent 창 열기/닫기 | `⌥⌘B` | `Ctrl+Alt+B` |
| 설정 (테마 바꾸기) | `⌘,` | `Ctrl+,` |

### 터미널 명령어

터미널을 열고(`⌘J` / `Ctrl+J`) 입력합니다. 진짜 쉘이 아니라 정해진 명령어만 알아듣습니다.

| 명령어 | 하는 일 |
| --- | --- |
| `news ls` | 뉴스 카테고리 목록 |
| `news ls ai` | AI 카테고리의 기사 목록 |
| `news cat 3` | 3번 기사 보기 |
| `news grep 엔비디아` | 전체 기사에서 키워드 검색 |
| `news bookmark 3` | 3번 기사 북마크 |
| `cd src/news` · `ls` · `cat ai.tsx` · `head ai.tsx` · `grep <키워드>` | 폴더 이동, 파일 목록, 기사 목록, 제목만 10개, 지금 폴더에서 찾기 |
| `help` · `clear` | 전체 명령어 보기, 화면 지우기 |

> (예정) 기사를 누르면 새 탭 대신 화면 안에서 기사 본문을 글로 읽을 수 있게 바뀝니다.

## 화면 기능

| VSCode에서 보이는 것 | 실제로는 |
| --- | --- |
| 탐색기의 폴더·파일 | 뉴스 카테고리, 기술 블로그, 테크 피드(GeekNews·Hacker News), 채용공고 |
| 에디터에 열린 코드 | 파일 확장자에 맞는 위장 코드. Alt+X를 누르는 동안만 기사 제목·요약이 코드·주석 모양으로 보임 |
| Command Palette | 기사 키워드 검색 (`news/ai:엔비디아`처럼 경로와 키워드로) |
| 터미널 | `cd` · `ls` · `cat`으로 폴더 이동, `news grep` 같은 명령어로 뉴스 검색. (예정) `news sub` · `news unsub`로 키워드 구독 |
| 활동 막대의 Containers | 커뮤니티 자유게시판. 누르면 에디터 탭에 `localhost:5173/community` 이슈 트래커처럼 글 목록이 보임. 사이드바에는 컨테이너 목록이 보임 |
| 화면 위쪽 선택창 (Quick Pick) | 로그인, 회원가입 |
| 왼쪽 아래 계정 메뉴 | 마이페이지 모달 (내 정보, 키워드 구독, 친구 관리, 회원 탈퇴) |
| `keywords.ts` | 구독한 키워드의 기사만 모아 보기 |
| 오른쪽 AI agent 창 | 익명 전체 채팅(Codex 탭), 친구와 1:1 채팅(Claude 탭) |
| 설정 탭 | 색 테마(기본 3종 + Dracula 등 9종), 아이콘 테마(Seti / Material), 폴더 구조 테마(React·Next.js·Vue 등) |
| 상태바 | 로그인 상태, 마지막 수집 시각, 구독 키워드 새 기사 수 |
| 메뉴 Help | Welcome (도움말), Welcome (비개발자용), 이용약관, 개인정보처리방침, 문의하기 |
| 브라우저 탭 제목 | 뉴스 제목 대신 파일 이름 (예: `index.ts — teum`) |

- 화면 틀: 메뉴바·탐색기·탭·에디터·터미널·상태바, 시작 화면(Welcome.md 사용 가이드), 패널 열고 닫기·크기 조절, OS별 창 버튼·단축키 표기
- 그 밖의 기능: 신고·제재, 인기 기사 순위, AI 이슈 요약, 미니게임(오목 실시간 대전, 대전 디펜스, 점수 랭킹), 관리자(게시글·회원 관리)

실제 VSCode 기능(파일 저장, Git, 익스텐션 설치 등)은 동작하지 않습니다. **동작하는 것처럼 보이기만** 합니다.

## 사용자 흐름

| 사용자 | 할 수 있는 일 |
| --- | --- |
| 비로그인 | 뉴스·기술 블로그·테크 피드·채용공고 보기, 키워드 검색, 테마 변경 |
| 로그인 (이메일 가입 또는 구글 로그인) | 비로그인 기능 + 키워드 구독, 마이페이지, 친구, 채팅, 커뮤니티 |
| 관리자 | 게시글 관리, 회원 관리 |

```
접속 → VSCode 화면 → 탐색기에서 카테고리 파일 열기 → Alt+X를 누르고 기사 읽기
     → 키워드 검색(Command Palette · 터미널) → (로그인) → 키워드 구독 · keywords.ts
```

## 보여 주는 콘텐츠

탐색기의 `src/` 폴더 안에 파일로 보입니다.

| 탐색기 위치 | 내용 |
| --- | --- |
| `src/news/` | 뉴스 카테고리 6개: AI(`ai.tsx`), 개발/기술(`dev.tsx`), 보안(`security.tsx`), 빅테크/산업(`bigtech.tsx`), 스타트업/투자(`startup.tsx`), 기타(`etc.tsx`) |
| `src/tech-blog/` | 기술 블로그. 회사마다 파일 하나(`toss.tsx` 등), 최신순, 원문은 새 탭으로 |
| `src/techfeed/` | 테크 피드: `geeknews/geeknews.tsx`(GeekNews, 최근 7일), `hackernews/hackernews.tsx`(Hacker News 인기글 30 · 최신글 50) |
| `src/jobs/` | 직무별 채용공고 파일 (`dev/`, `etc/`) |

같은 사건을 다룬 기사는 대표 기사 하나만 보이고, 기사마다 언론사와 원문 링크를 표시합니다.

## 서비스 원칙

- **비상업 서비스**입니다. 광고와 유료 기능이 없습니다.
- **기사 본문과 사진은 저장하지도 보여 주지도 않습니다.** 제목, 요약, 언론사, 원문 링크만 씁니다.
- 출처를 표시합니다: 언론사 이름과 원문 링크, "Powered by NewsData.io API".
- 소리·알림은 기본으로 꺼져 있습니다.
- VSCode는 마이크로소프트의 상표입니다. 로고를 쓰지 않으며, **VSCode 공식 서비스가 아닙니다.**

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
| 앱처럼 띄우기 | PWA |
| 백엔드 | Java 25, Spring Boot 4.2, MySQL 8.4, Redis 8 ([백엔드 저장소](https://github.com/prgrms-aibe-devcourse/AIBE8_FinalProject_BE_Team1)) |
| 배포 | AWS |

## 실행

```bash
cp .env.example .env   # 처음 한 번 (서버 주소 VITE_API_BASE_URL)
npm install
npm run dev            # http://localhost:5173
```

- 검사: `npm run lint` · `npm run typecheck` · `npm run build` · `npm run format:check` (PR마다 CI `frontend check`가 같은 검사를 돌림)
- 자세한 내용: [docs/FRONTEND.md](docs/FRONTEND.md)

## 폴더 구조

```
src/
├── api/        서버 요청 함수 (client.ts — 팀장, <도메인>.ts — 각자). 서버 API가 없으면 여기서만 더미를 돌려준다
├── vscode/     VSCode 부품 — 탭·에디터·터미널·Quick Pick·모달 틀 등 화면 컴포넌트 전부. 팀장만 수정
├── domains/    부품에 채울 내용 — 데이터 받아 오기(훅), 파일 내용 만들기, 탐색기 파일 경로, 터미널 명령어
├── shared/     vscode/와 domains/가 같이 쓰는 화면 아닌 코드 (newsCodeStyles, useStoredState)
└── styles/     VSCode 색 변수 (theme.css)
```

| 폴더 | 내용 | 담당 |
| --- | --- | --- |
| `domains/news` | 뉴스 카테고리 파일, 키워드 검색·구독, `keywords.ts`, 터미널 `news` 명령어 | 태민 (검색·터미널은 영서) |
| `domains/blog` | 기술 블로그 파일 | 현정 |
| `domains/techfeed` | GeekNews·Hacker News 파일 | 지웅 |
| `domains/job` | 채용공고 폴더·파일 | 지웅 |
| `domains/member` | 로그인·회원가입, 마이페이지, 설정 저장 | 영서 |
| `domains/friend` | 친구, 차단 | 영서 |
| `domains/chat` | 전체 채팅, 1:1 채팅 | 영서 |
| `domains/community` | 자유게시판, 신고 | 영서 |
| `domains/game` | 미니게임 | 영서 |
| `domains/admin` | 게시글·회원 관리 | 영서 |
| `domains/policy` | 이용약관, 개인정보처리방침 | 영서 |

- 화면 컴포넌트(`.tsx`)는 `vscode/`에, 기능마다 다른 내용은 `domains/`에 둡니다. 서버 요청은 `api/`에서만 합니다.
- 폴더 밖: `public/`(파비콘), `docs/`(개발 규칙, 이슈 정리), `.claude/skills/`(Claude Code 스킬 `/issue-note`)

## 개발 규칙

- 코드 작성 원칙: [docs/CLEAN_CODE.md](docs/CLEAN_CODE.md)
- Git·코드 컨벤션: [docs/CONVENTION.md](docs/CONVENTION.md)
- 폴더 구조·실행·CI: [docs/FRONTEND.md](docs/FRONTEND.md)
- 이슈 정리: [docs/issues/](docs/issues/README.md) — PR마다 작성, 없으면 CI 실패
- AI 작업 원칙: [CLAUDE.md](CLAUDE.md)
