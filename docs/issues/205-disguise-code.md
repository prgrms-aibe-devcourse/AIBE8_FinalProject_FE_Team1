# #205 위장 코드를 카테고리마다 다르게 하고 Alt+Z로 고치기

- 이슈: #205 · 담당: (작성자가 채우기) · 작성일: 2026-12-22

## 한 줄 요약

뉴스 파일을 열면 카테고리마다 다른 위장 코드가 보이고, Alt+Z(맥은 Option+Z)로 그 위장 코드를 내 코드처럼 고칠 수 있다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | `ai.tsx`는 AI 어시스턴트, `security.tsx`는 보안 설정 화면 코드처럼, 파일마다 다른 위장 코드가 보인다 (테마 6개 모두) |
| 화면 | 위장 코드를 고치는 동안 상태바에 `Editing disguise · ⌥Z to finish`가 보인다 |
| 새 함수 | `toDisguiseRole` (`folderThemes/disguiseRoles.ts`) — 파일 이름으로 위장 코드의 역할을 고른다 |
| 새 파일 | `folderThemes/disguiseCode/{react,nextjs,vue,vanilla,spring,django}.ts` — 테마마다 역할별 위장 코드 |
| 새 훅 | `useDisguiseEditing` — Alt+Z로 고치는 중인지, 고친 코드를 메모리에 기억한다 |
| 바뀐 것 | 테마 파일 6개 — 예전 위장 코드 함수를 지우고 `disguiseCode/`의 함수를 쓴다 |
| 바뀐 것 | `Workbench` — 고치는 중에는 Z 키(`useRevealKey`)를 끈다 |
| 바뀐 것 | `EditorArea` — 고치는 중에는 뉴스 파일을 입력 가능하게 열고, 고친 코드가 있으면 그것을 보여 준다 |
| 바뀐 것 | `welcomeGuide.ts`(Welcome.md 사용 가이드), `docs/FRONTEND.md` — Alt+Z 안내 |

## 흐름

```
위장 코드 보기
사용자: 탐색기에서 src/news/security.tsx 클릭
 → EditorArea(FileEditor): 뉴스 파일이고 Z를 누르지 않았으니 위장 코드를 고른다
 → layout.toDisguiseCode(path) → toReactDisguiseCode
 → toDisguiseRole('src/news/security.tsx') = 'securitySettings'
 → 화면: SecuritySettings 컴포넌트 코드
   (toss.tsx처럼 정해 두지 않은 이름 → 이름 글자로 역할 하나를 고른다. 같은 이름이면 늘 같은 역할)

위장 코드 고치기
사용자: 뉴스 파일을 보다가 Alt+Z
 → useDisguiseEditing: editingPath = 지금 파일 → isEditing = true
 → Workbench: useRevealKey를 끈다 (Z가 에디터에 글자로 입력됨)
 → EditorArea: isReadOnly = false, 입력하면 onDisguiseCodeChange → editedCodeByPath에 기억
 → 상태바: Editing disguise · ⌥Z to finish
사용자: 다시 Alt+Z
 → isEditing = false → 읽기 전용, Z 키 다시 켜짐
 → 화면: 고친 코드로 위장. Z를 누르면 뉴스, 떼면 고친 코드
사용자: 새로고침
 → 메모리가 비워져 원래 위장 코드로 돌아온다
```

## 핵심 컴포넌트·함수

### `toDisguiseRole(filePath)`

- 하는 일: 파일 이름을 소문자로 바꿔(`Ai.java` → `ai`) 정해 둔 역할을 찾고, 없으면 이름의 글자 코드 합으로 역할 하나를 고른다.
- 왜: 기술 블로그 회사·새 카테고리는 서버가 이름을 정해서 미리 적어 둘 수 없다. 무작위로 고르면 열 때마다 코드가 바뀌어 티가 나므로, 이름으로 늘 같은 역할이 나오게 했다.

```ts
export function toDisguiseRole(filePath: string): DisguiseRole {
  const key = toBaseName(filePath).replace(/[-_]/g, '').toLowerCase()
  return ROLE_BY_FILE_NAME[key] ?? pickRoleByName(key)
}
```

### 테마별 `CODE_BY_ROLE` (`disguiseCode/*.ts`)

- 하는 일: 역할 9개마다 그 언어다운 코드를 만든다. React는 컴포넌트, Spring은 컨트롤러·서비스·설정 클래스, Django는 뷰·시리얼라이저·모델처럼 보인다.
- 왜: `Record<DisguiseRole, ...>`로 두어서, 역할을 하나 더하면 모든 테마에 코드를 넣기 전까지 타입 검사가 실패한다. 한 테마만 빠뜨리는 일이 없다.
- Spring은 Java 규칙상 public 클래스 이름이 파일 이름과 같아야 해서, 클래스 이름은 역할과 상관없이 파일 이름(`Ai.java` → `class Ai`)을 쓴다.

```ts
const REACT_CODE_BY_ROLE: Record<DisguiseRole, (names: CodeNames) => string> = {
  assistant: ({ name }) => `... export default function ${name}Assistant() { ...`,
  // partnerTable, apiKeyForm, securitySettings ...
}
```

### `useDisguiseEditing(activeNewsFilePath)`

- 하는 일: 뉴스 파일을 보고 있을 때만 Alt+Z를 받아 "고치는 중"을 켜고 끈다. 고친 코드는 경로별로 state에 둔다.
- 왜: 고친 코드에는 회사 코드가 들어갈 수 있어서 서버에도 브라우저 저장소(localStorage)에도 넣지 않는다. 그래서 `useStoredState`가 아니라 `useState`를 쓴다.
- 왜 Alt+Z: Z 키는 에디터보다 먼저 키 입력을 가로채서(`useRevealKey`), 위장 코드를 그냥 입력 가능하게 하면 z를 칠 수 없다. 고치는 동안에만 Z 키를 끄도록 따로 켜고 끄는 키를 두었다.

```ts
setEditingPath((current) =>
  current === activeNewsFilePath ? undefined : activeNewsFilePath,
)
```

## 헷갈리기 쉬운 것

- `event.code === 'KeyZ'`: 맥에서 Option+Z는 `event.key`가 'Ω'라서 글자가 아니라 키 위치(`code`)로 비교한다. 한글 입력 상태에서도 같다.
- 고치는 동안에는 탭에 ●(저장 안 됨)가 붙지 않는다. 입력하는 즉시 위장 코드로 쓰고, ⌘S도 같은 일을 한다.

## 한계·다음 이슈

- 고친 코드는 새로고침하면 사라진다 (일부러 저장하지 않음).
- 폴더 구조 테마를 바꾸면 파일 경로가 달라져 고친 코드가 안 보인다. 원래 테마로 돌아오면 다시 보인다.
- Vue 테마의 `.ts` 위장 파일(테크 피드)은 피드·필터 두 역할만 따로 있고, 다른 역할이 오면 지표 컴포저블로 보인다.
