# #37 이슈 정리 양식과 issue-note 스킬 추가

- 이슈: #37 · 담당: 영서 · 작성일: 2026-12-04

## 한 줄 요약

이슈가 끝나면 흐름과 핵심 컴포넌트·함수를 `docs/issues/`에 남기는 양식과, 초안을 써 주는 Claude Code 스킬(`/issue-note`)을 추가했다. (BE #25와 같은 방식)

## 한 일

| 종류 | 내용 |
| --- | --- |
| 문서 | `docs/issues/README.md` — 언제·어디에, 사용법, 작성 규칙 |
| 문서 | `docs/issues/TEMPLATE.md` — 양식 |
| 스킬 | `.claude/skills/issue-note/SKILL.md` — `/issue-note` |
| 바뀐 것 | `docs/CONVENTION.md` — 작업 순서 「4. 이슈 정리 작성」, PR 규칙 |
| 바뀐 것 | `CLAUDE.md` — 「PR을 올리기 전에」 |

## 흐름

```
기능 브랜치에서 작업 끝
 → /issue-note (또는 "PR 올려 줘" → CLAUDE.md를 보고 Claude가 먼저 실행)
 → 스킬: 브랜치 이름 → 이슈 번호·파일 이름 → 이슈·diff·코드 읽기 → TEMPLATE대로 초안
 → 작성자가 읽고 고침 → 코드와 같은 PR로 올림
```

## 핵심 설정

### 파일 이름 = 브랜치 이름에서 type을 뺀 것

- `feat/12-terminal` → `docs/issues/12-terminal.md`
- 왜: 스킬과 CI(#39)가 브랜치 이름만 보고 파일 위치를 알 수 있다.

### 스킬은 "왜"를 지어내지 않는다

- 이슈·PR·주석·커밋에서 이유를 못 찾으면 `왜: (작성자가 채우기)`로 남긴다.
- 왜: 그럴듯한 이유를 지어내면 나중에 읽는 사람이 사실로 믿는다.

## 헷갈리기 쉬운 것

- **명령어 이름**: 스킬 폴더 이름(`.claude/skills/issue-note/`)이 `/issue-note`가 된다. 저장소에 있으니 pull만 하면 팀원 모두 쓸 수 있다.

## 한계·다음 이슈

- 빠뜨려도 막지 않는다 → CI 검사(#39)
