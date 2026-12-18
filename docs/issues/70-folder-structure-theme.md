# #70 폴더 구조 테마가 없다 (React·Next.js·Vue 등)

- 이슈: #70 · 담당: 영서 · 작성일: 2026-12-10

## 한 줄 요약

설정 모달 Appearance > Folder Structure Theme에서 React·Next.js·Vue·HTML·CSS·JS·Spring·Django를 고르면, 같은 뉴스가 그 프로젝트의 폴더 구조·파일 이름·위장 코드로 보인다.

## 한 일

| 테마 | AI 뉴스 파일 | 위장 코드 | 바깥 파일 |
| --- | --- | --- | --- |
| React (기본) | `src/news/ai.tsx` | React 대시보드 컴포넌트 | package.json, vite.config.ts, index.html, src/App.tsx … |
| Next.js | `app/news/ai.tsx` (12/10 결정: 확장자는 React와 같게) | 서버 컴포넌트 | package.json, next.config.ts, app/layout.tsx … |
| Vue | `src/news/ai.vue` | `<script setup>` 컴포넌트 (테크 피드 .ts는 컴포저블) | package.json, vite.config.ts, src/App.vue … |
| HTML·CSS·JS | `js/news/ai.js` | DOM에 카드를 그리는 모듈 | index.html, css/style.css, js/main.js |
| Spring (Java) | `src/main/java/com/dashboard/news/Ai.java` | `@Service` 클래스 | build.gradle, application.yml, DashboardApplication.java |
| Django (Python) | `news/ai.py` | REST framework 뷰 | manage.py, requirements.txt, dashboard/settings.py … |

| 종류 | 내용 |
| --- | --- |
| 새 폴더 | `vscode/folderThemes/` — 테마마다 파일 하나 (`react.ts`·`nextjs.ts`·`vue.ts`·`vanilla.ts`·`spring.ts`·`django.ts`), 공통 타입 `types.ts` |
| 바뀐 것 | `workspaceLayout.ts` — `FOLDER_STRUCTURE_THEMES`, 테마별 배치 `WORKSPACE_LAYOUTS`, 테마를 바꿀 때 탭 경로를 옮기는 `createPathMover` |
| 바뀐 것 | `Workbench` — 테마 저장(`readme.folderStructureTheme`), `changeFolderStructureTheme` |
| 바뀐 것 | `useEditorTabs.replaceTabs`, `useExplorerTree.isCreatedNode`·`clearCreatedNodes`, `useDirtyFiles.forgetAllFiles` |
| 바뀐 것 | `fileTypes`·`NewsEditor` — Vue(.vue), Groovy(.gradle) 문법 색 |
| 삭제 | `disguiseCode.ts` (React 테마로 옮김), `workspaceFiles.ts`의 프로젝트 파일 목록 (React 테마로 옮김) |

## 흐름

```
사용자: 설정 모달 → Appearance → Folder Structure Theme → Spring (Java)
 → Workbench.changeFolderStructureTheme('spring')
   ① 열린 탭 바꾸기 (editorTabs.replaceTabs)
      - 뉴스·기술 블로그·테크 피드: createPathMover로 새 경로 (ai.tsx → Ai.java)
      - 프로젝트 파일: 새 테마에도 있으면 그대로(README.md), 없으면 닫기(index.html)
      - 직접 만든 파일: 닫기 / Welcome·약관: 그대로
   ② 직접 만든 파일·폴더와 저장 기록 지우기
   ③ setFolderStructureTheme('spring') (브라우저에 저장)
 → workspaceLayout = WORKSPACE_LAYOUTS.spring → 탐색기·탭·검색·Welcome·터미널이 새 배치를 따름
 → 탐색기(key)·터미널(key)은 새로 만들어짐: 새 테마의 처음 펼친 폴더, 새 터미널
```

## 핵심 컴포넌트·함수

### `FolderStructureThemeDefinition` (folderThemes/types.ts)

- 하는 일: 테마 하나가 정하는 것 — 프로젝트 파일, 빈 폴더, 처음 펼칠 폴더, 뉴스 폴더, 파일 이름 규칙(`toNewsFileName`), 기술 블로그·테크 피드 경로, 위장 코드(`toDisguiseCode`).
- 왜: 테마를 더할 때 파일 하나만 쓰면 되게 한다. 나머지 코드는 배치(`WorkspaceLayout`)만 본다.

### `createPathMover()`

- 하는 일: 앞 테마의 경로 → 이름표(`news:AI`, `techBlog`…) → 새 테마의 경로로 바꾼다.
- 왜: 테마를 바꿔도 보던 뉴스 탭이 그대로 남아야 한다 (12/10 결정).

```ts
const key = keysByOldPath.get(path)          // 'src/news/ai.tsx' → 'news:AI'
return key === undefined ? undefined : newPathsByKey.get(key) // → '.../news/Ai.java'
```

## 다른 사람이 쓰는 법

- 테마를 더하려면 `folderThemes/`에 정의 파일을 만들고 `workspaceLayout.ts`의 `FOLDER_STRUCTURE_THEMES`·`THEME_DEFINITIONS`에 한 줄씩 넣는다.
- 채용공고(#61) 파일은 각 테마의 `emptyFolderPaths`에 있는 jobs 폴더(`src/jobs`, `app/jobs`, `js/jobs`, `.../dashboard/jobs`, `jobs`)에 넣는다.

## 헷갈리기 쉬운 것

- 탐색기·터미널의 `key={folderStructureTheme}`: key가 바뀌면 컴포넌트를 새로 만든다. 펼친 폴더·터미널의 지금 폴더(cd)가 새 테마에 없을 수 있어서 처음 상태로 돌린다.

## 한계·다음 이슈

- 테마를 바꾸면 터미널에 쓰던 내용이 지워진다 (다른 프로젝트를 연 것처럼).
- Z를 누르면 보이는 뉴스 배열은 모든 테마에서 같은 JavaScript 모양이다 (정해진 대로). Java·Python 파일에서는 문법 색이 조금 어색할 수 있다.
- 노션 와이어프레임 P-09b·P-10의 Next.js 경로(`app/news/ai/page.tsx`)는 `app/news/ai.tsx`로 고쳐야 한다.
