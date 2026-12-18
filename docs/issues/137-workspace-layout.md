# #137 파일 경로가 코드 곳곳에 고정 글자로 적혀 있어 폴더 구조 테마를 붙일 수 없다

- 이슈: #137 · 담당: 영서 · 작성일: 2026-12-10

## 한 줄 요약

`src/news/ai.tsx` 같은 경로를 `vscode/workspaceLayout.ts` 한곳에서 정하도록 바꿨다. 화면은 그대로이고, 폴더 구조 테마(#70)는 배치를 하나씩 더하기만 하면 된다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 새 파일 | `workspaceLayout.ts` — `WorkspaceLayout`(파일 배치), `REACT_LAYOUT`, `WorkspaceLayoutContext`·`useWorkspaceLayout`, `toNewsBaseName` |
| 삭제 | `domains/news/newsFiles.ts` (`NEWS_FOLDER_PATH`·`toNewsFilePath`·`findNewsCategory` → 배치로 옮김) |
| 바뀐 것 | `domains/blog/techBlogFile.ts` — `TECH_BLOG_FILE_PATH` 삭제 (글 내용 만들기는 그대로) |
| 바뀐 것 | `domains/techfeed/techFeedFiles.ts` — `GEEKNEWS_FILE_PATH`·`HACKER_NEWS_FILE_PATH`·`TECH_FEED_FILE_PATHS` 삭제 (글 내용 만들기는 그대로) |
| 바뀐 것 | `domains/news/searchNews.ts` — `searchNewsLines`가 파일 경로 계산 함수(`toFilePath`)를 받는다 |
| 바뀐 것 | `useExplorerTree` — 배치를 받아 파일 경로에서 폴더를 자동으로 만든다 (`toAncestorPaths`) |
| 바뀐 것 | `workspaceFiles.ts` — 빈 폴더만 적는다(`node_modules`·`public`·`src/jobs`), `INITIALLY_OPEN_FOLDER_PATHS`·`findProjectFile` 삭제 |
| 바뀐 것 | `Workbench`·`EditorArea`·`ExplorerView`·`CommandPalette`·`SearchView`·`WelcomePage`·`newsFileContent` — 배치를 보고 경로를 계산 |

## 흐름

```
Workbench: workspaceLayout = REACT_LAYOUT (#70에서 고른 테마의 배치로 바뀜)
 → <WorkspaceLayoutContext.Provider value={workspaceLayout}>
 → 화면 컴포넌트: useWorkspaceLayout()로 꺼내 씀
     layout.newsFilePath(category)   → 'src/news/ai.tsx'
     layout.newsFileName(category)   → 'ai.tsx' (서버의 'ai.tsx'에서 확장자를 떼고 테마 확장자를 붙임)
     layout.findNewsCategory(categories, path) / layout.isTechFile(path) / layout.findProjectFile(path)
 → 훅·함수: 배치를 인자로 받음 (useExplorerTree, toNewsFileContentByPath, searchNewsLines의 toFilePath)
```

## 핵심 컴포넌트·함수

### `createWorkspaceLayout()`

- 하는 일: 테마마다 다른 값(뉴스 폴더, 확장자, 기술 블로그·테크 피드 경로, 프로젝트 파일)을 받아, 경로를 계산하는 함수까지 붙인 배치를 만든다.
- 왜: 경로가 15곳에 글자로 적혀 있으면 테마를 바꿀 때 15곳을 다 고쳐야 한다. 한곳에서 계산하면 테마 하나 = 배치 하나다.

### `toAncestorPaths()` (useExplorerTree)

- 하는 일: `src/main/java/.../Ai.java` 같은 파일 경로에서 부모 폴더를 모두 만든다.
- 왜: Spring처럼 폴더가 깊은 테마에서 중간 폴더를 일일이 적지 않아도 된다.

## 다른 사람이 쓰는 법

- 파일 경로가 필요하면 글자로 적지 말고 `useWorkspaceLayout()`(컴포넌트) 또는 배치 인자(함수)로 받는다.
- 도메인 코드는 파일 "내용"만 만든다. 파일이 "어디에" 있는지는 `vscode/workspaceLayout.ts`가 정한다.

## 헷갈리기 쉬운 것

- `<T extends NewsCategoryResponse>(categories: T[]) => T`: 넘긴 목록과 같은 타입을 그대로 돌려준다 (NewsCategory를 넘기면 NewsCategory).

## 한계·다음 이슈

- 테마는 아직 React 하나다 → #70에서 Next.js·Vue·HTML·Spring·Django 배치와 설정 항목을 더한다.
- Command Palette 파일 목록 오른쪽 설명이 `src`에서 `src/news`(실제 폴더 경로)로 바뀌었다. 이번 PR에서 화면이 달라진 곳은 여기 하나다.
