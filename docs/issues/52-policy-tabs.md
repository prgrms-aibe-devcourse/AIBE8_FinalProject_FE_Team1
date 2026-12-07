# #52 이용약관·개인정보처리방침을 볼 곳이 없다

- 이슈: #52 · 담당: 영서 · 작성일: 2026-12-07

## 한 줄 요약

메뉴 Help → 이용약관 / 개인정보처리방침을 누르면 `이용약관.md`, `개인정보처리방침.md`가 읽기 전용 에디터 탭으로 열린다 (와이어프레임 P-17).

## 한 일

| 종류 | 내용 |
| --- | --- |
| 새 파일 | `domains/policy/policyDocuments.ts` — 두 문서의 글과 탭 id(`policy://이용약관.md`) |
| 새 폴더 | `domains/policy/` (README 포함) |
| 바뀐 것 | `EditorArea` — 약관 탭이면 약관 글을 읽기 전용으로, 경로 표시줄에는 파일 이름만 |
| 바뀐 것 | `appMenus.ts`·`TitleBar`·`Workbench` — Help 메뉴 두 항목에 탭 열기 연결 |

## 흐름

```
☰ → Help → 이용약관
 → Workbench: editorTabs.openTab('policy://이용약관.md')
 → EditorArea.FileEditor: findPolicyDocument(탭 id) → 문서 찾음
 → NewsEditor: 마크다운으로 색칠, 읽기 전용 (입력하면 "Cannot edit in read-only editor")
```

## 핵심 컴포넌트·함수

### 탭 id `policy://이용약관.md`

- 왜: 탭 id는 파일 경로다. 탐색기에 사용자가 `이용약관.md`를 만들어도 겹치지 않도록 Welcome 탭(`welcome://`)처럼 앞에 표시를 붙였다.

## 다른 사람이 쓰는 법

- 회원가입 약관 단계의 "열어 보기"(#75)는 `TERMS_OF_SERVICE_TAB_ID` / `PRIVACY_POLICY_TAB_ID`로 `openTab`하면 된다.

## 한계·다음 이슈

- 글은 노션 「서비스 정책」을 옮긴 **초안**이다. 문의 이메일과 개인정보 보호 책임자는 정해지지 않아 "(정해지면 넣기)"로 두었다.
- 서비스 정책 페이지 중 공통·회원·개인정보·저작권·신고 제재 부분만 옮겼다.
