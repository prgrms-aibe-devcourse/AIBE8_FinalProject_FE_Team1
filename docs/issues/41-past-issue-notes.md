# #41 #1~#35 이슈 정리 추가

- 이슈: #41 · 담당: 영서 · 작성일: 2026-12-04

## 한 줄 요약

이슈 정리 양식(#37)이 생기기 전에 끝난 이슈 18개의 정리 문서를 `docs/issues/`에 만들었다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 문서 | 저장소·규칙: #1 README, #2 규칙 문서, #3 프로젝트 생성, #31 CI, #33 승인 규칙, #35 이슈 템플릿 이름 |
| 문서 | 화면: #4 VSCode 화면 틀, #8 에디터 색, #9 기사 형식, #10 탐색기, #11 아이콘, #12 터미널, #13 Command Palette, #21 저장 안 한 파일 배지, #22 글꼴·스타일 |
| 문서 | 구조: #25 api 계층, #27 터미널 명령어 등록, #28 vscode/·domains/ 폴더 |

## 흐름

```
이슈·PR 본문·diff 읽기
 → 현재 코드(frontend/src)와 대조
 → 이후 PR에서 바뀐 부분은 현재 기준으로 쓰고 (#N에서 바뀜) 표시
 → 이유를 못 찾은 곳은 (작성자가 채우기)
```

## 다른 사람이 쓰는 법

- 자기 도메인을 화면에 붙일 때 먼저 읽을 문서: `28-domain-folders.md`(폴더 규칙), `25-news-api-layer.md`(api 함수 추가), `27-terminal-command-registry.md`(터미널 명령어 등록)

## 한계·다음 이슈

- 이유를 찾지 못해 「(작성자가 채우기)」로 남긴 곳 3개: `4-workbench-layout.md`(VSCode와 나란히 놓은 스크린샷), `8-editor-colors.md`(`useEditorReady()`가 지금도 필요한지), `9-article-format.md`(`link`를 배열 모양으로 보여 주는 이유)
- 쓰면서 본 것: `vscode/NewsTerminal.tsx` 주석이 옛 함수 이름 `runNewsCommand`를 가리킨다(지금은 `runTerminalCommand`). `docs/FRONTEND.md`는 CI가 dev PR에서만 돈다고 적혀 있지만 main에서도 돈다.
