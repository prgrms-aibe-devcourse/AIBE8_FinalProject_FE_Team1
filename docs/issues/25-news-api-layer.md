# #25 뉴스 데이터를 api 계층에서 받아오기

- 이슈: #25 · 담당: 영서 · 작성일: 2026-12-04

## 한 줄 요약

화면 6곳이 샘플 뉴스를 각자 import하던 것을, `api/news.ts`에서 한 번 받아 `Workbench`가 나눠 주도록 바꿨다. 화면 모양은 그대로다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 새 파일 | `api/client.ts` — axios 인스턴스 `apiClient` (서버 주소 `VITE_API_BASE_URL`) |
| 새 함수 | `api/news.ts`의 `getNewsCategories()` — 지금은 샘플을 돌려준다 |
| 새 훅 | `useNewsCategories` — 화면이 열릴 때 뉴스를 한 번 받아 온다 |
| 옮긴 것 | 뉴스 타입 `NewsCategory`, `NewsArticle` → `api/news.ts` |
| 바뀐 것 | `Workbench` — 받은 뉴스를 탐색기·에디터·시작 화면·Command Palette·터미널에 props로 넘김 |
| 바뀐 것 | 검색·터미널 명령·뉴스 파일 찾기 함수가 `categories`를 인자로 받음 |
| 바뀐 것 | `useExplorerTree` — 뉴스 파일과 화면에서 만든 파일·폴더를 따로 관리 |
| 바뀐 것 | `StatusBar` — 불러오기 실패 시 `⚠ Failed to load news` |
| 설정 | `frontend/.env.example` (`VITE_API_BASE_URL=http://localhost:8080`) |

- axios: 서버에 요청을 보내는 라이브러리. `fetch`와 비슷하지만 공통 설정(서버 주소, 토큰 붙이기)을 한곳에 둘 수 있다.
- 지금 경로(`domains/news/`, `vscode/`)는 #28에서 옮긴 뒤 기준이다. 이 이슈 때는 `news/`, `components/workbench/`였다.

## 흐름

```
사용자: 페이지 열기
 → Workbench (컴포넌트)
 → useNewsCategories (훅): 처음 한 번 getNewsCategories() 호출
 → api/news.ts: getNewsCategories() → 지금은 sampleNewsCategories를 그대로 돌려줌
      (에러가 나면 hasLoadError = true)
 → Workbench가 news.categories를 나눠 줌
      → useExplorerTree · EditorArea(→ WelcomePage) · Panel(→ NewsTerminal) · CommandPalette
 → 화면: 탐색기에 카테고리 파일, 에디터·검색·터미널이 같은 뉴스로 동작
      (실패하면 탐색기는 비고, 상태바에 ⚠ Failed to load news)
```

## 핵심 컴포넌트·함수

### `getNewsCategories()` (`api/news.ts`)

- 하는 일: 뉴스 카테고리 목록을 돌려준다. 지금은 샘플, 백엔드가 생기면 `apiClient` 호출로 바꾼다.
- 왜: 샘플을 6곳에서 직접 import하면 백엔드를 붙일 때 6곳을 고쳐야 한다. 이 함수 안만 바꾸면 되게 했다.
- 왜 `async`: 나중에 서버 요청으로 바꿔도 부르는 쪽(`useNewsCategories`)은 고치지 않게.

```ts
// 백엔드 뉴스 API가 생기면 이 함수 안만 apiClient 호출로 바꾼다
export async function getNewsCategories(): Promise<NewsCategory[]> {
  return sampleNewsCategories
}
```

### `apiClient` (`api/client.ts`)

- 하는 일: 서버 주소가 들어간 axios 인스턴스 하나. 모든 서버 요청은 이걸로 보낸다.
- 왜 axios: 백엔드 연결과 로그인(토큰 인터셉터)을 바로 이어서 할 예정이라서. 인터셉터는 자리만 주석으로 남겼다.
- 인터셉터: 요청을 보내기 직전·응답을 받은 직후에 끼어드는 함수. 토큰을 붙이거나 401이면 토큰을 다시 받는 데 쓴다.

```ts
export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL,
})
```

### `useNewsCategories()` (`domains/news/useNewsCategories.ts`)

- 하는 일: 화면이 열릴 때 뉴스를 한 번 받아 `{ categories, hasLoadError }`를 돌려준다. 받기 전에는 빈 목록이다.
- 왜 `isCancelled`: 받아 오기 전에 화면이 사라졌으면 결과를 버린다 (사라진 화면의 state를 바꾸지 않게).

```ts
const loadedCategories = await getNewsCategories()
if (!isCancelled) {
  setCategories(loadedCategories)
}
```

### `useExplorerTree(categories)` (`vscode/useExplorerTree.ts`)

- 하는 일: 뉴스 파일은 받은 `categories`로 매번 계산하고, 사용자가 만든 파일·폴더만 state(`createdNodes`)에 둔다.
- 왜: 둘을 한 state에 넣으면 뉴스가 늦게 도착할 때 덮어쓰면서 사용자가 만든 파일이 사라진다.

```ts
const [createdNodes, setCreatedNodes] = useState<ExplorerNode[]>([])
const newsNodes = [NEWS_FOLDER_NODE, ...categories.map(toNewsNode)]
const nodes = [...newsNodes, ...createdNodes]
```

## 다른 사람이 쓰는 법

자기 도메인의 서버 요청 함수는 `api/<도메인>.ts`에 `api/news.ts`와 같은 모양으로 만든다.

```ts
// api/member.ts (예시)
import { apiClient } from './client'

export type Member = { memberId: number; nickname: string }

export async function getMyInfo(): Promise<Member> {
  const response = await apiClient.get<Member>('/api/members/me')
  return response.data
}
```

- 컴포넌트에서 `fetch`·`axios`를 직접 쓰지 않는다. 항상 `apiClient`로 보낸다.
- 응답 타입(`Member`)도 같은 `api/<도메인>.ts`에 둔다. `NewsCategory`가 `api/news.ts`에 있는 것과 같다.
- 화면에서는 `domains/<도메인>/use<이름>.ts` 훅에서 이 함수를 부르고, 실패하면 에러 state를 돌려준다 (`useNewsCategories` 참고).
- 처음 한 번 `frontend/.env.example`을 `.env`로 복사한다. 서버 주소를 바꿀 땐 `.env`의 `VITE_API_BASE_URL`만 고친다.

## 헷갈리기 쉬운 것

- **`import.meta.env.VITE_...`**: Vite가 `.env`의 값을 코드에 넣어 주는 방법. 이름이 `VITE_`로 시작해야 브라우저 코드에서 읽힌다. 타입은 `vite-env.d.ts`에 적었다.
- **터미널은 왜 ref로 뉴스를 읽나**: `NewsTerminal`은 xterm 터미널을 처음 한 번만 만든다. 그때의 `newsCategories`를 붙잡고 있으면 나중에 도착한 뉴스를 못 본다. 그래서 `newsCategoriesRef.current`에 최신 값을 넣어 두고 명령 실행 때 읽는다.
- **뉴스 파일은 이름 바꾸기·삭제가 막힌다**: 받은 데이터로 계산한 파일이라 state에 없다. `isProtected()`가 막는다.

## 한계·다음 이슈

- `getNewsCategories()`는 아직 샘플을 돌려준다. 백엔드 뉴스 API가 생기면 함수 안만 바꾼다.
- 토큰 인터셉터·401 처리는 로그인 작업 때 `api/client.ts`에 붙인다.
- 터미널 명령 함수가 `categories`를 받게 한 부분은 #27에서 `CommandContext`로 바뀜.
