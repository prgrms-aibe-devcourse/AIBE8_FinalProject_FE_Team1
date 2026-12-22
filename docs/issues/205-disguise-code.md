# #205 위장 코드를 카테고리마다 다르게 하고, 바로 고칠 수 있게 하기 (뉴스 보기는 Alt+Z)

- 이슈: #205 · 담당: (작성자가 채우기) · 작성일: 2026-12-22

## 한 줄 요약

뉴스 파일을 열면 카테고리마다 다른 위장 코드가 보이고, 그 코드를 바로 고칠 수 있다. 뉴스는 Z 대신 Alt+Z(맥은 ⌥Z)로 본다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | `ai.tsx`는 AI 어시스턴트, `security.tsx`는 보안 설정 화면 코드처럼, 파일마다 다른 위장 코드가 보인다 (테마 6개 모두) |
| 화면 | 위장 코드를 다른 파일처럼 바로 고칠 수 있다. 고친 코드는 메모리에만 두고 새로고침하면 원래대로 돌아간다 |
| 화면 | 뉴스 보기 키가 Alt+Z로 바뀌었다. 상태바는 `⌥Z: Hold` / `⌥Z: Toggle` (윈도우는 `Alt+Z: …`) |
| 새 함수 | `toDisguiseRole` (`folderThemes/disguiseRoles.ts`) — 파일 이름으로 위장 코드의 역할을 고른다 |
| 새 파일 | `folderThemes/disguiseCode/{react,nextjs,vue,vanilla,spring,django}.ts` — 테마마다 역할별 위장 코드 |
| 새 훅 | `useDisguiseEdits` — 파일 경로별로 고친 위장 코드를 메모리에 기억한다 |
| 바뀐 것 | `useRevealKey` — Z 대신 Alt+Z. Alt를 먼저 떼도 Z를 뗄 때까지 z가 입력되지 않게 막는다 |
| 바뀐 것 | `EditorArea` — 위장 코드는 입력 가능, 뉴스를 보여 주는 동안만 읽기 전용. 고친 코드가 있으면 그것을 보여 준다 |
| 바뀐 것 | 테마 파일 6개 — 예전 위장 코드 함수를 지우고 `disguiseCode/`의 함수를 쓴다 |
| 바뀐 것 | 안내 문구 — Welcome.md 가이드, 설정(Reveal Key Mode), 서비스 소개 창, 상태바, README, `docs/FRONTEND.md` |

## 흐름

```
위장 코드 보기
사용자: 탐색기에서 src/news/security.tsx 클릭
 → EditorArea(FileEditor): 뉴스 파일이고 Alt+Z를 누르지 않았으니 위장 코드를 고른다
 → 고친 코드(editedDisguiseCodeByPath)가 있으면 그것, 없으면 layout.toDisguiseCode(path)
 → toReactDisguiseCode → toDisguiseRole('src/news/security.tsx') = 'securitySettings'
 → 화면: SecuritySettings 컴포넌트 코드
   (toss.tsx처럼 정해 두지 않은 이름 → 이름 글자로 역할 하나를 고른다. 같은 이름이면 늘 같은 역할)

위장 코드 고치기
사용자: 위장 코드에 입력 (z도 그대로 입력된다)
 → NewsEditor onContentChange → onDisguiseCodeChange → useDisguiseEdits.updateCode
 → 탭에 ●(저장 안 됨)는 붙지 않는다. 다른 탭을 보고 돌아와도 고친 코드가 보인다
 → 새로고침하면 메모리가 비워져 원래 위장 코드

뉴스 보기
사용자: Alt+Z를 누르고 있기 (hold) / 한 번 누르기 (toggle)
 → useRevealKey: isHeld / isToggledOn = true
 → EditorArea: 뉴스 모델(news-reveal://경로)을 읽기 전용으로 보여 준다
 → Z나 Alt를 떼면(hold) / 다시 누르면(toggle) 위장 코드로 돌아온다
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

### `useRevealKey(isEnabled, mode)` — Alt+Z

- 하는 일: 뉴스 파일을 보고 있을 때 Alt+Z를 받아 뉴스를 보여 줄지 알려 준다.
- 왜 Alt+Z: 위장 코드를 바로 고칠 수 있게 되면서 Z만 쓰면 z를 입력할 수 없다. Alt만 쓰면 Option+화살표(단어 이동), Alt+Tab(창 전환), 윈도우 메뉴와 겹친다. 진짜 VSCode에서도 Alt+Z는 "줄 바꿈" 단축키라 옆에서 봐도 어색하지 않다.
- Alt를 먼저 떼고 Z를 계속 누르면 반복해서 오는 Z가 z로 입력되므로, Z를 뗄 때까지 막는다.

```ts
if (isZPressedForReveal && event.code === 'KeyZ') {
  event.preventDefault()
  event.stopPropagation()
  return
}
```

### `useDisguiseEdits()`

- 하는 일: 고친 위장 코드를 파일 경로별로 state에 둔다.
- 왜: 고친 코드에는 회사 코드가 들어갈 수 있어서 서버에도 브라우저 저장소(localStorage)에도 넣지 않는다. 그래서 `useStoredState`가 아니라 `useState`를 쓴다.

## 헷갈리기 쉬운 것

- `event.code === 'KeyZ'`: 맥에서 Option+Z는 `event.key`가 'Ω'라서, 글자가 아니라 키 위치(`code`)로 비교한다. 한글 입력 상태에서도 같다.
- 위장 코드를 고쳐도 탭에 ●가 붙지 않는다. 입력하는 즉시 위장 코드로 쓰고, ⌘S도 같은 일을 한다.

## 한계·다음 이슈

- 고친 코드는 새로고침하면 사라진다 (일부러 저장하지 않음).
- 폴더 구조 테마를 바꾸면 파일 경로가 달라져 고친 코드가 안 보인다. 원래 테마로 돌아오면 다시 보인다.
- 한글 입력 상태에서 Option+Z를 눌렀을 때와 윈도우의 Alt+Z는 직접 눌러 확인하지 못했다.
- Vue 테마의 `.ts` 위장 파일(테크 피드)은 피드·필터 두 역할만 따로 있고, 다른 역할이 오면 지표 컴포저블로 보인다.
