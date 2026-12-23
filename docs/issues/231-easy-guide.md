# #231 비개발자용 도움말과 탐색기 README

- 이슈: #231 · 담당: Luvys99 · 작성일: 2026-12-23

## 한 줄 요약

개발 용어를 모르는 사람이 읽는 도움말이 하나 더 생겼고, 탐색기의 README 파일로도 도움말을 열 수 있다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | 메뉴 Help → Welcome (비개발자용)에서 `Welcome-easy.md` 탭이 열린다. 두 도움말은 서로 링크로 오간다 |
| 화면 | 탐색기의 `README.md`·`README-easy.md`를 열면 같은 도움말이 미리보기로 보인다 |
| 화면 | 개발자용 도움말에 폴더 구조 모양의 안내. 파일 이름을 누르면 그 파일이 열린다 |
| 화면 | 모든 스크롤바를 VSCode처럼 반투명 회색으로 맞췄다 (`src/index.css`) |
| 바뀐 것 | `welcomeGuide.ts` — `findWelcomeGuide(tabId)`가 탭에 맞는 도움말을 찾는다 |
| 바뀐 것 | `markdownBlocks.ts`·`MarkdownPreview` — 폴더 구조 블록(` ```tree `)을 그린다 |
| 지운 것 | 폴더 구조 테마 6개에 있던 위장용 `README.md` |
| 문서 | 저장소 `README.md`에 이용 방법, 비개발자용 `README-easy.md` 추가 |

## 흐름

```
사용자: 탐색기에서 README-easy.md 클릭 (또는 메뉴 Help → Welcome (비개발자용))
 → useEditorTabs.openTab(탭 id)
 → EditorArea: findWelcomeGuide(탭 id)
     - 도움말이면 WelcomePage, 아니면(undefined) 원래처럼 코드 에디터
 → WelcomePage: guide.toMarkdown(layout)   파일 경로는 지금 폴더 구조 테마를 따른다
 → MarkdownPreview: 제목·표·폴더 구조로 그린다. 파일 링크를 누르면 그 파일 탭이 열린다
```

## 핵심 컴포넌트·함수

### `findWelcomeGuide(tabId)`

- 하는 일: 탭 id로 도움말(파일 이름과 글을 만드는 함수)을 찾는다
- 왜: 도움말을 여는 탭이 4개(Welcome 2개, README 2개)로 늘었다. 탭·에디터·검색이 각자 비교하지 않고 이 함수 하나로 묻는다

```ts
case README_PATH:
  return { ...DEVELOPER_GUIDE, fileName: README_PATH }
```

### `TreeRowView` (MarkdownPreview)

- 하는 일: 폴더 구조 블록의 한 줄을 깊이만큼 들여 써서 아이콘·이름·설명으로 그린다
- 왜: 표로는 어떤 파일이 어느 폴더에 있는지 보이지 않는다

## 다른 사람이 쓰는 법

- 스크롤바 모양은 `src/index.css`에서 모두 정한다. 새 화면에서 따로 적지 않는다
- 뉴스 카테고리나 기술 블로그 회사가 바뀌면 `welcomeGuide.ts`의 `toFolderTree()`와 두 README도 같이 고친다

## 한계·다음 이슈

- 저장소의 README 두 개와 사이트 안 도움말은 따로 적은 글이다. 한쪽을 고치면 다른 쪽도 고쳐야 한다
- 화면 확인은 react 테마와 Chrome에서만 했다
