# #40 CLAUDE.md·README에서 없는 backend/·desktop(Electron) 구조 지우기

- 이슈: #40 · 담당: 영서 · 작성일: 2026-12-04

## 한 줄 요약

저장소를 FE·BE로 나눈 뒤에도 남아 있던 `backend/`, `desktop/`(Electron) 내용을 지우고, 지금 저장소(`frontend/`만)와 결정(PWA 예정)에 맞췄다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 바뀐 것 | `CLAUDE.md` — 명령어·구조를 `frontend/`만, 백엔드는 별도 저장소를 가리킴. 백엔드 도구(Checkstyle·ArchUnit, ErrorCode) 언급을 프론트에 맞게 |
| 바뀐 것 | `README.md` — 저장소 구조, 기술 스택(Desktop → PWA 예정, Spring Boot 4.2, MySQL·Redis) |

## 흐름

```
팀원이 Claude Code로 작업
 → Claude가 CLAUDE.md를 읽음
 → (전) "backend/에서 ./gradlew check" → 없는 폴더를 찾음
 → (후) frontend/ 명령어만, 백엔드는 BE 저장소
```

- 왜: CLAUDE.md는 Claude Code가 매번 읽는 안내라서, 틀린 구조가 있으면 없는 폴더를 찾거나 백엔드 규칙을 프론트에 적용할 수 있다.

## 한계·다음 이슈

- docs/FRONTEND.md·CONVENTION.md에는 옛 구조가 없었다 (grep으로 확인).
