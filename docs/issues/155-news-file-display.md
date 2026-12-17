# #155 뉴스 폴더 기타 파일 맨 아래 배치와 배열 이름 영어로

- 이슈: #155 · 담당: 태민 · 작성일: 2026-12-17

## 한 줄 요약

뉴스 폴더에서 기타(etc) 카테고리 파일이 항상 맨 아래에 보이고, 뉴스 파일 안의 배열 이름이 `realTimeNews`, `news`로 바뀌었다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | 탐색기 뉴스 폴더: 모든 폴더 구조 테마에서 etc 파일이 맨 아래 (예: `... stock.tsx, etc.tsx`, `... Stock.java, Etc.java`) |
| 화면 | 뉴스 파일: `const 실시간_뉴스` → `const realTimeNews`, `const 뉴스` → `const news`. 경로 표시줄 끝도 `realTimeNews` |
| 바뀐 것 | `useExplorerTree` — `ExplorerNode.sortLast` 추가, 뉴스 파일 노드에 카테고리 값으로 표시, `compareFoldersFirst`에 비교 한 단계 추가 (탐색기 담당 영서님 코드) |
| 바뀐 것 | `toNewsFileContent` — `REALTIME_NEWS_VARIABLE_NAME`, `NEWS_VARIABLE_NAME` 값과 예시 주석 |
| 바뀐 것 | 블록을 `실시간_뉴스`라고 부르던 주석 (`EditorArea`, `newsCommands`, `useNewsCategories`, `api/news.ts`) |

## 흐름

```
탐색기가 폴더를 그림
 → useExplorerTree.getChildren(폴더 경로)
     toBuiltInNodes: 뉴스 카테고리마다 파일 노드를 만들고, category가 'ETC'면 sortLast: true
     compareFoldersFirst: ① 폴더 먼저 ② sortLast 없는 것 먼저 ③ 이름순
 → 화면: ai, bigtech, ... , stock, (사용자가 만든 파일), etc

사용자: 카테고리 파일을 열고 Z로 뉴스 보기
 → toNewsFileContent: const realTimeNews = [...], 실시간을 다 불러오면 const news = [...]
 → EditorArea: 경로 표시줄 끝에 REALTIME_NEWS_VARIABLE_NAME (realTimeNews)
```

## 핵심 컴포넌트·함수

### `toBuiltInNodes()`의 뉴스 파일 노드

- 하는 일: 뉴스 파일 노드를 만들 때 기타 카테고리에만 `sortLast`를 붙인다.
- 왜: 기타는 주제가 아니라 다른 카테고리에 안 맞는 기사를 모은 곳이라 맨 아래가 자연스럽다. 파일 이름(etc.tsx, Etc.java)은 테마마다 달라서 서버가 주는 카테고리 값(`'ETC'`)으로 고른다.

```ts
const path = layout.newsFilePath(category)
return {
  path,
  name: getNodeName(path),
  kind: 'file',
  sortLast: category.category === SORT_LAST_NEWS_CATEGORY,
}
```

### `compareFoldersFirst()`

- 하는 일: 폴더 우선, 그다음 `sortLast`, 마지막으로 이름순으로 비교한다.
- 왜: `sortLast`가 붙은 노드는 기타 파일 하나뿐이라, 나머지 파일과 다른 폴더의 정렬은 전과 같다. 사용자가 뉴스 폴더에 만든 파일도 이름순 자리에 들어가고 etc는 맨 아래에 남는다.

```ts
if (Boolean(left.sortLast) !== Boolean(right.sortLast)) {
  return left.sortLast ? 1 : -1
}
return left.name.localeCompare(right.name)
```

## 다른 사람이 쓰는 법

- 탐색기에서 어떤 파일을 이름순과 상관없이 맨 아래에 두고 싶으면 그 `ExplorerNode`에 `sortLast: true`를 붙인다.
- 뉴스 파일 배열 이름은 `toNewsFileContent.ts`의 두 상수만 쓴다. 글자를 직접 적지 않는다.

## 한계·다음 이슈

- 경로 표시줄은 뉴스 블록(`const news`)까지 스크롤해도 `realTimeNews`를 보여 준다. 원래 동작 그대로다.
- 이 브랜치는 #154(백엔드 API 연결) 병합 전 dev에서 시작해서, 화면 확인은 샘플 데이터(카테고리 9개)로 했다. #154와 합쳐도 충돌은 없다.
