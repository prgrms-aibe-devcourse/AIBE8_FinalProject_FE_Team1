# #178 도메인이 vscode/를 가져다 쓰는 곳 정리하고 린트로 막기

- 이슈: #178 · 담당: 영서 · 작성일: 2026-12-21

## 한 줄 요약

도메인 코드가 `vscode/`에서 가져다 쓰던 파일 4개를 규칙에 맞게 정리하고, 다시 어기면 `npm run lint`가 실패하게 했다. 화면은 바뀌지 않는다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 새 폴더 | `src/shared/` — 화면과 상관없이 `vscode/`와 `domains/`가 같이 쓰는 코드. `newsCodeStyles.ts`, `useStoredState.ts`를 `vscode/`에서 옮겼다 (내용은 그대로) |
| 새 파일 | `vscode/quickInputStep.ts` — 선택창 한 단계의 타입(`QuickInputStep`, `QuickPickItem`, `QuickCheckItem`)을 `QuickInput.tsx`에서 떼어 냈다 |
| 린트 | `.oxlintrc.json` — `src/domains/**`는 `vscode/`에서 `terminalCommand`·`terminalHelp`·`quickInputStep`만 가져다 쓸 수 있다. `src/shared/**`는 `vscode/`·`domains/`를 가져다 쓰지 않는다 |
| 문서 | `CONVENTION.md` 규칙 문장, `FRONTEND.md`·`README.md`·`CLAUDE.md` 폴더 안내에 `shared/` 추가 |
| 바뀐 것 | 위 파일을 쓰던 곳의 import 경로만 (도메인 9곳, vscode 6곳) |

## 흐름

```
누가 domains/ 파일에서 vscode/의 다른 파일을 import
 → npm run lint (oxlint, no-restricted-imports)
 → error: "도메인이 vscode/에서 가져다 쓰는 것은 부품 모양(terminalCommand·terminalHelp·quickInputStep)뿐이다 ..."
 → CI(frontend check)가 실패해 병합할 수 없다
```

## 어디에 두나

| 무엇 | 어디 | 도메인이 써도 되나 |
| --- | --- | --- |
| 도메인이 채워 넘기는 부품 모양 (터미널 명령어, 선택창 단계) | `vscode/terminalCommand.ts`, `vscode/terminalHelp.ts`, `vscode/quickInputStep.ts` | 된다 |
| 화면과 상관없이 같이 쓰는 코드 (언어 모양, 저장되는 상태) | `shared/` | 된다 |
| 화면 컴포넌트·그 밖의 `vscode/` 파일 | `vscode/` | 안 된다 (린트 에러) |

- 왜 둘로 나눴나: 부품 모양은 그 부품(터미널, 선택창)과 같이 바뀌므로 부품 옆 `vscode/`에 둔다. `newsCodeStyles`·`useStoredState`는 어느 부품에도 속하지 않아서 `shared/`로 뺐다
- 왜 `QuickInput.tsx`에서 타입을 뗐나: 도메인이 화면 컴포넌트 파일(`.tsx`)을 가져다 쓰지 않게, 허용 목록에는 모양만 담은 `.ts` 파일만 둔다

```json
"group": ["**/vscode/*", "!**/vscode/terminalCommand", "!**/vscode/terminalHelp", "!**/vscode/quickInputStep"]
```

## 다른 사람이 쓰는 법

- 선택창 단계 타입: `import type { QuickInputStep } from '../../vscode/quickInputStep'`
- 새로고침해도 남는 상태: `import { useStoredState } from '../../shared/useStoredState'`
- 뉴스처럼 보는 파일의 언어 모양: `import { toComment, type NewsCodeStyle } from '../../shared/newsCodeStyles'`
- 도메인에서 `vscode/`의 다른 파일이 필요하면, 그 코드를 `shared/`로 옮기거나 허용 목록에 넣는 것을 팀장과 정한다

## 헷갈리기 쉬운 것

- `no-restricted-imports`의 `group`: 막을 경로 모양 목록. 앞에 `!`를 붙인 모양은 막지 않는다 (허용 목록)

## 한계·다음 이슈

- 도메인끼리 서로 import하지 않는다는 규칙(CONVENTION.md)은 아직 린트로 막지 않는다
