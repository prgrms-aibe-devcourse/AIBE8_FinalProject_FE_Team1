# #166 기술 블로그를 회사별 파일로 나누고 백엔드 API로 연결

- 이슈: #166 · 담당: 현정 · 작성일: 2026-12-19

## 한 줄 요약

기술 블로그 폴더에 회사마다 파일이 하나씩 생기고 그 안의 글을 샘플 데이터 대신 백엔드 기술 블로그 API에서 받아 온다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| api | `GET /api/public/tech-blogs` (BLOG-01 · BE #236): 회사 목록 `{ sourceId, name, fileName }` |
| api | `GET /api/public/tech-blogs/{sourceId}/articles?cursor=` (BLOG-02 · BE #237): 회사 글 20개씩 `{ items, nextCursor, hasNext }` |
| 바뀐 것 | `useTechBlog`: 회사 배열을 들고 `loadMore(sourceId)` · `loadAll(sourceId)`로 회사 하나씩 더 불러온다. |
| 바뀐 것 | `techBlogFile.ts`: `TechBlog` 타입을 `TechBlogCompany`(회사 정보 + 글 + 커서)로 바꿨다. 파일 맨 위 주석이 `// 토스 기술 블로그 · 최신순`이 된다. 글을 끝까지 불러오면 맨 아래에 `// 마지막 글입니다`를 보여 준다. |
| 바뀐 것 | 폴더 구조 테마: `techBlogFilePath` 대신 `techBlogFolderPath`를 둔다. 회사 파일 이름은 뉴스와 같은 `toNewsFileName` 규칙으로 만든다. |
| 바뀐 것 | `workspaceLayout`: `techBlogFilePath(company)` · `findTechBlogCompany()`를 더했다. 테마 전환 이름표는 `techBlog:913`처럼 회사마다 다르다. |
| 바뀐 것 | `useExplorerTree` · `newsFileContent` · `EditorArea` · `Workbench`: 회사 목록을 받아 회사 파일 노드와 내용과 `loadMore`를 연결한다. |
| 지운 것 | `domains/blog/sampleTechBlog.ts` (샘플 회사 9곳과 글) |
| 문서 | `docs/FRONTEND.md` · `domains/blog/README.md`의 단일 파일 설명 |

## 흐름

```
사용자: 페이지 열기
 → useTechBlog (훅)
     ① getTechBlogCompanies() → GET /api/public/tech-blogs → 회사 9곳 (출처 id 순서)
     ② 회사마다 getTechBlogArticles(sourceId) → GET /api/public/tech-blogs/913/articles
      (실패하면 hasLoadError = true → 상태바에 경고)
 → 화면: 탐색기 tech-blog 폴더에 toss.tsx 등 9개 (확장자와 대소문자는 폴더 구조 테마가 붙임. Spring이면 Toss.java)

사용자: 회사 파일을 열고 Z를 누른 채 끝까지 스크롤
 → EditorArea toLoadMore → useTechBlog.loadMore(sourceId)
 → getTechBlogArticles(sourceId, nextCursor) → .../913/articles?cursor=...
 → 화면: 그 회사 글이 20개씩 이어 붙음

사용자: 터미널에서 cat src/tech-blog/toss.tsx
 → Workbench.loadAllNewsFileSources → findTechBlogCompany → useTechBlog.loadAll(sourceId)
 → 화면: 그 회사 글 전체가 찍힘
```

## 핵심 결정

### 회사는 sourceId로 구분한다

서버 응답에 있고 회사 글 목록 API 주소에도 쓰는 값이다.
테마를 바꿀 때 열린 탭을 옮기는 이름표도 `techBlog:${sourceId}`로 만든다.

### 회사 파일 이름은 뉴스 카테고리 파일과 같은 규칙이다

서버가 `toss`처럼 확장자 없는 이름을 준다.
테마의 `toNewsFileName`이 확장자와 대소문자를 붙인다 (React `toss.tsx` · Spring `Toss.java` · Django `toss.py`).
그래서 테마에 기술 블로그 전용 파일 이름 함수를 따로 두지 않았다.

### 회사 목록이 오기 전에도 tech-blog 폴더는 보인다

뉴스 폴더처럼 `leafFolderPaths`에 `techBlogFolderPath`를 넣었다.

### 검색 · Command Palette · 터미널 news 명령어에는 넣지 않았다

예전에도 기술 블로그는 이 기능에 들어 있지 않았고 이슈 범위 밖이다.

## 다른 사람이 쓰는 법

- 회사 파일인지 알려면 `layout.findTechBlogCompany(companies, path)`를 쓴다.
- 기술 블로그·테크 피드 파일인지 알려면 `layout.isTechFile(path, companies)`를 쓴다. 회사 목록을 같이 넘겨야 한다.

## 헷갈리기 쉬운 것

- 개발 모드(StrictMode)에서는 처음 화면을 열 때 회사 목록과 첫 페이지 요청이 두 번씩 나간다. 뉴스도 같고 배포 빌드에서는 한 번이다.
- 로컬 DB에 글이 20개 이하인 회사(카카오 · 카카오페이 · 우아한형제들)는 스크롤해도 더 불러오지 않는다. 이때는 `// 마지막 글입니다`가 보인다.
- 탐색기는 파일을 이름순으로 그려서 회사 파일이 서버가 준 id 순서가 아니라 알파벳 순서로 보인다.

## 한계·다음 이슈

- 회사 목록과 첫 페이지 캐시는 없다. 백엔드 캐시는 나중에 성능 개선으로 한다.
- 테마 전환 뒤 회사 파일 경로는 코드로만 확인했고 화면에서는 확인하지 못했다.

## 확인 결과

`npm run lint` · `npm run typecheck` · `npm run format:check` · `npm run build`가 모두 통과했다.

| 확인 | 방법 | 결과 |
| --- | --- | --- |
| 회사 파일 목록 | 로컬 백엔드 + `npm run dev` 화면 | tech-blog 폴더에 banksalad.tsx부터 woowahan.tsx까지 9개 |
| 회사 글 | toss.tsx를 열고 Z | `// 토스 기술 블로그 · 최신순`과 토스 실제 글이 최신순으로 보임 |
| 무한 스크롤 | 올리브영(글 213개) 파일을 끝까지 스크롤한 뒤 네트워크 요청 | `/920/articles?cursor=...` 요청이 한 번 나가고 200. 다음 20개가 이어 붙음 |
| 마지막 글 안내 | 카카오(글 11개) 파일 맨 아래 | `// 마지막 글입니다`가 보임 |
