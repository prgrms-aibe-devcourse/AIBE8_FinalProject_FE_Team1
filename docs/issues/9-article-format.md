# #9 기사 파일을 팀에서 정한 형식으로 바꾸기

- 이슈: #9 · 담당: 영서 · 작성일: 2026-12-04

## 한 줄 요약

카테고리 파일이 `사회.mjs` 같은 한글 이름의 JavaScript 파일이 되고, 열면 기사가 `const articles = [ { title, content, link, source } ]` 배열로 보인다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | 탐색기·탭: `사회.mjs`, `IT.mjs`, `정치.mjs`, `경제.mjs`, `문화.mjs` + 노란 `JS` 아이콘 |
| 화면 | 경로: `src > 사회.mjs > articles` (변수 심볼 아이콘), 상태바 언어 `JavaScript` |
| 새 파일 | `fileTypes.ts` — 확장자별 에디터 언어·상태바 언어 이름·아이콘을 한곳에서 정함 (`getFileType()`) |
| 새 컴포넌트 | `FileIcon` — 파일 이름을 받아 확장자 아이콘을 그림 |
| 바뀐 것 | `toNewsFileContent()` — `export const article01 = {...}` 여러 개 → `const articles = [...]` 배열 하나 |
| 바뀐 것 | 기사 데이터 항목 `summary·press·publishedAt` → `content·source`, 카테고리의 `label` 삭제 |
| 바뀐 것 | `NewsEditor` — 언어를 `typescript` 고정 → `languageId` props로 받음 |

## 흐름

```
사용자: 탐색기에서 사회.mjs 클릭
 → FileEditor (EditorArea.tsx 안)
      fileName = "사회.mjs"
      getFileType(fileName) → { languageId: 'javascript', languageLabel: 'JavaScript', iconText: 'JS' }
 → 경로:   FileIcon + "사회.mjs" + (뉴스 파일이면) > articles
 → 에디터: NewsEditor(languageId='javascript', content=toNewsFileContent(category))
 → 상태바: StatusBar도 getFileType(activeTabId).languageLabel → "{ } JavaScript"
```

- 확장자 표에 없으면 `Plain Text`, `≡` 아이콘으로 보인다.

## 핵심 컴포넌트·함수

### `toNewsFileContent()` / `toArticleBlock()`

- 하는 일: 카테고리 하나를 에디터에 열 JavaScript 코드 문자열로 바꾼다. 기사 하나 = 배열 안 객체 하나.
- 왜 이 모양: 팀 디자인 형식 `const articles = [ { title, content, link, source }, ... ]`에 맞췄다 (이슈·주석).
- 왜 `JSON.stringify`: 따옴표가 들어간 제목도 깨지지 않는 문자열이 된다 (주석). 전에는 `'`만 직접 바꿔 줬다.

```ts
`    title: ${JSON.stringify(article.title)},`,
`    content: ${JSON.stringify(article.content)},`,
`    link: [${JSON.stringify(article.link)}],`,
```

### `getFileType()` (`fileTypes.ts`)

- 하는 일: 파일 이름의 마지막 `.` 뒤 확장자로 `FileType`(에디터 언어, 상태바 이름, 아이콘 글자·색)을 찾는다.
- 왜 한곳에: 탭·탐색기·경로·상태바가 같은 값을 쓴다 (PR). 전에는 탭·탐색기·경로에 `TS` 글자가, 상태바에 `TypeScript`가 따로 적혀 있었다.

```ts
export function getFileType(fileName: string): FileType {
  const extension = fileName.split('.').pop() ?? ''
  return FILE_TYPES[extension] ?? PLAIN_TEXT
}
```

### `FileIcon`

- 하는 일: `getFileType(fileName)`의 `iconText`를 `iconColor`로 그린다. 탭·탐색기·경로가 같이 쓴다.
- 지금은 `jsx`·`tsx`면 글자 대신 React 원자 모양 SVG를 그린다 (#11에서 바뀜).

## 다른 사람이 쓰는 법

- 새 확장자를 보여주려면 `vscode/fileTypes.ts`의 `FILE_TYPES`에 한 줄 추가한다. 아이콘·에디터 색·상태바가 같이 바뀐다.
- 파일 아이콘은 `<FileIcon fileName="사회.mjs" />`로 쓴다. 색·글자를 직접 적지 않는다.

## 헷갈리기 쉬운 것

- **`link: [ "..." ]`**: 링크 문자열을 대괄호 배열로 감싸 보여준다. 데이터(`NewsArticle.link`)는 문자열 하나다. 배열로 감싼 이유: (작성자가 채우기)
- **`.mjs`**: JavaScript 모듈 파일 확장자. 에디터에서는 `.js`와 똑같이 JavaScript로 칠해진다.
- **경로의 `articles`**: 실제 코드 분석이 아니라 `ARTICLES_VARIABLE_NAME` 상수를 그대로 보여준다. 뉴스 파일일 때만 붙는다.

## 한계·다음 이슈

- 파일 위치는 지금 기준이다: `fileTypes.ts`·`FileIcon`은 `vscode/`, `toNewsFileContent`·`sampleNews`는 `domains/news/` (#28에서 바뀜). `NewsArticle`·`NewsCategory` 타입은 `api/news.ts`로 옮겼다 (#25에서 바뀜).
- 팀 형식에 없는 기사 시간(`publishedAt`)·카테고리 이름(`label`)은 뺐다. 그래서 지금 파일에는 기사 시간이 안 보인다.
- 파일 이름과 기사 형식은 고정이다. README의 「프로젝트 구조 테마」(Next.js면 `page.tsx`처럼)는 아직 없다.
