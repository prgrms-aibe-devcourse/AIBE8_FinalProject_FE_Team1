# 작업 원칙

이 저장소의 코드는 다음 작업의 본보기가 된다. 기존 코드의 패턴을 따르되,
따르려는 패턴이 우회 코드나 중복으로 보이면 복제하지 말고 먼저 알린다.
코드 작성 원칙은 docs/CLEAN_CODE.md, 컨벤션은 docs/CONVENTION.md를 따른다.

## 서비스 컨셉
- VSCode처럼 **보이기만** 하는 뉴스 서비스다. 실제 VSCode 기능(파일 저장, Git, 진짜 쉘 실행)은 만들지 않는다.
- 터미널은 진짜 쉘이 아니라 `news ls`, `news grep` 같은 정해진 명령어만 해석한다.
- 외부 UI 라이브러리(Monaco, xterm.js, cmdk)는 감싸는 컴포넌트 하나에서만 import한다.

## 주석 (배포 전까지)
- 팀원 대부분이 React를 처음 쓴다. `frontend/` 코드에는 React를 모르는 사람도 읽을 수 있게 **과할 정도로** 주석을 단다.
- 컴포넌트·props·훅(useState·useEffect·useRef)·조건부 렌더링·map·이벤트 함수마다 무엇을 하고 화면이 어떻게 바뀌는지 적는다.
- React 문법·개념 설명은 `// [React]`(JSX 안에서는 `{/* [React] ... */}`)로 시작한다. 배포할 때 이 표시로 찾아 지운다.
- 자세한 규칙과 예시는 docs/CLEAN_CODE.md 「3. 주석」.

## 문제를 고칠 때
- 증상을 덮지 말고 근본 원인을 고친다. sleep, 재시도, 예외 무시, 경고 억제로
  넘어가고 싶으면 멈추고 원인을 설명한다.
- 린트·타입·테스트가 실패하면 규칙을 끄거나 테스트를 약하게 만들지 않는다.
- 옳은 일을 하지 않은 이유를 주석에 적지 않는다.
- 새로 만들기 전에 기존 컴포넌트·훅·api 함수가 있는지 먼저 찾는다.

## 작업을 끝냈다고 말하기 전에
- 빌드와 검사를 실행하고 결과를 보여준다.
- 동작이 바뀌었으면 실제로 실행한 증거(화면 스크린샷, 요청과 응답, 로그)를 남긴다.
- 확인하지 못한 부분은 그대로 밝힌다.

## PR을 올리기 전에
- issue-note 스킬로 docs/issues/<이슈번호>-<기능명>.md를 작성해 같은 PR에 넣는다.
- 확인한 완료 조건만 이슈 체크박스에 체크한다.

## 같은 지적을 다시 받았을 때
- 이 문서에 문장을 추가하기보다 oxlint 규칙이나 타입·테스트로
  자동 차단할 방법을 먼저 제안한다.

## 명령어
- `frontend/` 안에서: npm run dev / npm run lint / npm run typecheck / npm run build / npm run format

## 구조
- frontend/: 웹 화면 (React + TypeScript + Vite)
  - api/: 서버 요청, vscode/: VSCode 모양 화면 틀, domains/{도메인}: 도메인 화면 — 자세한 내용은 docs/FRONTEND.md
- 백엔드는 별도 저장소(AIBE8_FinalProject_BE_Team1)에 있다. API 경로·응답 모양은 백엔드 저장소와 노션 API 명세서를 따른다.
