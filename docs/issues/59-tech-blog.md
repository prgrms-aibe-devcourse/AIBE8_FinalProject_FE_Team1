# #59 기술 블로그 글을 볼 파일이 없다 (techBlog.tsx)

- 이슈: #59 · 담당: 영서 · 작성일: 2026-12-07

## 한 줄 요약

탐색기 `src/tech-blog/techBlog.tsx`를 열면 위장 코드가 보이고, Z를 누르는 동안만 기술 블로그 9곳의 글이 `const 기술_블로그 = [...]`로 최신순 20개씩 보인다 (와이어프레임 P-03a, 요구사항 BLOG-01·02·04).

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | 탐색기 `src/tech-blog/techBlog.tsx`, 에디터 경로 표시줄 끝 `기술_블로그` |
| api | `api/techBlog.ts` — `getTechBlogArticles(cursor)`, 20개씩. 지금은 샘플 데이터가 답한다. 글 모양 `TechBlogArticle`은 뉴스 기사(`NewsArticle`)와 같다 |
| 새 훅·함수 | `useTechBlog` — 첫 20개를 받고, `loadMore`로 다음 20개를 이어 붙인다 |
| 새 훅·함수 | `toTechBlogFileContent` — 글 목록을 `// 기술 블로그 9곳 · 최신순` + `const 기술_블로그 = [...]`로. 글이 없으면 `// 아직 수집한 글이 없습니다` |
| 바뀐 것 | `toNewsFileContent`의 `toArticleBlock`을 내보내 기술 블로그도 같은 블록 모양을 쓴다 |
| 바뀐 것 | `EditorArea` — 뉴스 카테고리 파일처럼 기술 블로그 파일도 위장 코드 + Z, 끝까지 스크롤하면 더 불러오기 |
| 바뀐 것 | `Workbench` — 기술 블로그 파일에서도 Z 키가 동작, 불러오기 실패는 상태바 "Failed to load news"에 같이 보인다 |
| 바뀐 것 | `useExplorerTree` — 기술 블로그 파일을 처음부터 있는 파일로 (이름 바꾸기·삭제 막힘) |

## 흐름

```
화면 열림 → useTechBlog → getTechBlogArticles() 첫 20개
탐색기 techBlog.tsx 클릭 → 위장 코드 (TechBlogDashboard)
Z 누르는 동안 → toTechBlogFileContent → const 기술_블로그 = [ { title, content, link, source, date }, ... ]
끝까지 스크롤 → NewsEditor.onScrollToEnd → loadMore → 다음 20개 이어 붙임 → nextCursor가 없으면 멈춤
링크 Cmd(Ctrl)+클릭 → Monaco가 새 탭으로 연다 (window.open, noopener)
```

## 핵심 컴포넌트·함수

### `toTechBlogFileContent(techBlog)`

- 하는 일: 불러온 글을 에디터에 보일 글로 바꾼다. 남은 글이 있으면 맨 아래 `// 스크롤하면 20개씩 더 불러옵니다`.
- 왜: 글 하나의 모양이 뉴스와 같아서(`title·content·link·source·date`) 뉴스의 `toArticleBlock`을 그대로 쓴다.

### `useTechBlog()`

- 하는 일: `{ techBlog, hasLoadError, loadMore }`. `useNewsCategories`와 같은 방식이지만 카테고리·블록이 없어 커서 하나만 들고 있다.

## 다른 사람이 쓰는 법

- 백엔드 API가 생기면 `src/api/techBlog.ts`의 `getTechBlogArticles` 안만 `apiClient` 호출로 바꾼다.
- 경로는 가안 `GET /api/public/tech-blogs/articles?cursor=`. 노션 API 명세 초안(12/4)은 회사별 파일이라 경로가 다르므로 맞춰야 한다.

## 헷갈리기 쉬운 것

- 링크 열기는 따로 만든 코드가 없다. Monaco가 `https://` 주소를 링크로 알아보고, Cmd(Ctrl)+클릭하면 새 탭으로 연다.
- 와이어프레임 그림의 필드 이름(`summary·company·url`)이 아니라 #55 뉴스와 같은 `content·source·link`를 쓴다 (API 명세 BLOG-02 응답과 같다).

## 한계·다음 이슈

- Command Palette 검색과 터미널 `news`·`cat`은 아직 뉴스 카테고리 파일만 찾는다 (#62·#63).
- 샘플 회사 9곳과 글은 예시다. 실제 수집 대상은 서비스 정책을 따른다.
