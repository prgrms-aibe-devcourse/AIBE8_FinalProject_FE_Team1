# #157 Z를 누르면 보이는 뉴스 배열이 모든 언어에서 JS 모양이다

- 이슈: #157 · 담당: 영서 · 작성일: 2026-12-17

## 한 줄 요약

뉴스 파일을 Z로 열면 배열이 파일 언어 모양으로 보인다. `.java`는 Java 빌더, `.py`는 Python 딕셔너리 리스트, `.vue`는 `<script setup>` 안의 배열이다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | Spring 테마 `Ai.java`를 Z로 열면 `List<Article> 실시간_뉴스 = List.of(Article.builder().title("…")…build(), …);` |
| 화면 | Django 테마 `ai.py`는 `실시간_뉴스 = [{"title": "…"}, …]`, 주석은 `#` |
| 화면 | Vue 테마 `ai.vue`는 `<script setup lang="ts">`로 감싼 JS 배열. React·Next.js·HTML/CSS/JS는 그대로 |
| 새 파일 | `vscode/newsCodeStyles.ts` — 언어별 배열 쓰는 법(`NewsCodeStyle`)과 확장자로 고르는 `toNewsCodeStyle(path)` |
| 바뀐 것 | `toNewsFileContent`·`toTechBlogFileContent`·`toGeekNewsFileContent`·`toHackerNewsFileContent` — `style`을 받아 그 모양으로 쓴다 |
| 바뀐 것 | `searchNews.ts`(Command Palette·Search) — 파일 언어 모양에서 제목·요약 줄을 찾는다 |
| 바뀐 것 | `fileCommands.ts`(터미널 `head`·`grep`·`cat`) — 제목 줄 찾기와 주석 색칠을 파일 언어로 |

## 흐름

```
사용자: 탐색기에서 Ai.java를 열고 Z를 누름
 → EditorArea → toNewsFileContentByPath(path, …)
 → toNewsCodeStyle('…/Ai.java') = Java 모양
 → toNewsFileContent(category, style): 무엇을 넣을지(필드·주석 내용)는 도메인이 정하고,
   어떻게 쓸지(List.of, .title("…"))는 style이 정한다
 → 화면: Java 모양 배열 (기사가 없으면 List.of(); + // 아직 기사가 없습니다)

사용자: 터미널에서 head Ai.java / grep 엔비디아
 → fileCommands: toNewsCodeStyle(path).articleTextLine으로 .title("…") 줄을 찾음
 → 화면: 제목 10개 / Ai.java:4 (에디터 줄 번호와 같다)
```

## 핵심 컴포넌트·함수

### `NewsCodeStyle` (`vscode/newsCodeStyles.ts`)

- 하는 일: 언어 하나의 배열 쓰는 법. 주석 기호, 배열 줄 만들기, 파일 감싸기(Vue), 제목·요약 줄 찾는 정규식
- 왜: 배열을 쓰는 곳(파일 내용 4종)과 읽는 곳(검색·터미널)이 같은 모양을 봐야 줄 번호가 맞는다. 한 곳에 두면 언어를 추가할 때 여기만 고친다

```ts
const NEWS_CODE_STYLES: Record<string, NewsCodeStyle> = {
  vue: VUE_STYLE,
  java: JAVA_STYLE,
  py: PYTHON_STYLE,
}
```

### `articleTextLine`

- 하는 일: 제목·요약 줄을 찾는다. 그룹 1 값 앞부분, 그룹 2 필드 이름, 그룹 3 값
- 왜: 검색은 값 앞부분을 빼고 찾아야 'title'을 검색해도 모든 제목 줄이 걸리지 않는다

```ts
articleTextLine: /^(\s*\.(title|content)\()"((?:[^"\\]|\\.)*)"/,
```

## 다른 사람이 쓰는 법

- 뉴스처럼 보는 새 파일(예: 채용공고 배열)을 만들 때 `const x = [` 문자열을 직접 쓰지 말고 `style.toArrayLines(이름, 필드 배열)`과 `toComment(style, 글)`을 쓴다. 필드는 `{ name, value }` 배열이다
- 파일 경로가 있으면 `toNewsCodeStyle(path)`로 style을 얻는다

## 한계·다음 이슈

- Java는 `Article` 타입 하나로 모든 파일을 쓴다 (뉴스·기술 블로그·테크 피드 구분 없음)
- 터미널 `cat`의 키 색칠(하늘색)은 JS의 `title:` 모양만 칠한다. Java·Python은 문자열(주황)·주석(초록)만 칠한다
