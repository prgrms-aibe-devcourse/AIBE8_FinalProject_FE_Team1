# #8 에디터 코드 색상을 VSCode와 똑같이 맞추기

- 이슈: #8 · 담당: 영서 · 작성일: 2026-12-04

## 한 줄 요약

Monaco 기본 색칠 대신 Shiki로 VSCode와 같은 문법·테마를 적용해, 기사 코드의 객체 키·변수·문자열 색이 VSCode Dark Modern과 같아졌다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | 에디터의 키(하늘색), 상수(파란색), 문자열·키워드 색이 VSCode와 같음 |
| 새 함수 | `setupEditor()` — Shiki 하이라이터를 만들어 Monaco에 연결 |
| 새 함수 | `createTheme()` — Dark+ 코드 색 + Dark Modern 에디터 색으로 테마 만들기 |
| 새 훅 | `useEditorReady()` — 준비가 끝나기 전에는 에디터를 그리지 않음 |
| 설치 | `shiki`, `@shikijs/monaco` |
| 바뀐 것 | `NewsEditor` — `monaco.editor.defineTheme`로 만든 테마 → Shiki 테마 |

- Shiki(VSCode와 같은 TextMate 문법·테마로 코드에 색을 칠하는 라이브러리)
- TextMate 문법(VSCode가 "이 글자는 변수, 이 글자는 키"를 나누는 규칙 파일)

## 흐름

```
앱 시작 (NewsEditor.tsx를 처음 import할 때 한 번)
 → setupEditor()
      ① createTheme(): Shiki의 dark-plus 테마를 불러와 에디터 색만 Dark Modern으로 덮어쓰기
      ② createHighlighter({ themes, langs }): 하이라이터 만들기
      ③ shikiToMonaco(highlighter, monaco): Monaco가 Shiki 규칙으로 색을 칠하게 연결
 → editorReady (Promise) 완료
 → useEditorReady() → isReady = true
 → NewsEditor: <Editor theme="readme-dark-modern" /> 그림   (준비 전에는 null, 아무것도 안 보임)
```

## 핵심 컴포넌트·함수

### `setupEditor()`

- 하는 일: 하이라이터를 만들고 Monaco에 붙인다. 모듈 맨 위에서 한 번만 실행하고, 결과 Promise를 `editorReady`에 둔다.
- 왜 Shiki: Monaco 기본 색칠 규칙은 VSCode(TextMate 문법)와 달라서 객체 키·변수가 흰색으로 보인다 (이슈·주석).

```ts
const theme = await createTheme()
const highlighter = await createHighlighter({ themes: [theme], langs: HIGHLIGHT_LANGUAGES })
shikiToMonaco(highlighter, monaco)
```

### `createTheme()`

- 하는 일: `dark-plus` 테마를 펼쳐 복사하고 `editor.background` 같은 에디터 색만 바꾼다.
- 왜: Dark Modern은 Dark+와 코드 색이 같고 화면 색만 다르다. 그래서 Dark+에 Dark Modern 에디터 색을 덮어쓴다 (주석).

```ts
const darkPlus = (await bundledThemes['dark-plus']()).default
return { ...darkPlus, name: THEME_NAME, colors: { ...darkPlus.colors, 'editor.background': '#1F1F1F' /* ... */ } }
```

### `useEditorReady()`

- 하는 일: `editorReady`가 끝나면 `true`가 되는 훅. `NewsEditor`는 `false`일 때 `null`을 돌려준다.
- 왜: (작성자가 채우기) — 처음에는 「글꼴을 먼저 불러온 뒤 에디터를 띄워 커서 위치가 어긋나지 않게」 하려고 기다렸다 (PR). 글꼴은 #22에서 빠졌고, 지금은 하이라이터 준비만 기다린다.

## 헷갈리기 쉬운 것

- **Dark+ vs Dark Modern**: 둘 다 VSCode 기본 어두운 테마. 코드 글자 색은 같고, 배경·줄 번호 같은 화면 색만 다르다.
- **`theme` 이름**: Monaco에 넘기는 `THEME_NAME = 'readme-dark-modern'`은 우리가 붙인 이름이다. `createTheme()`의 `name`과 같아야 한다.

## 한계·다음 이슈

- 이 PR에서는 키·변수를 Victor Mono 기울임(필기체) 글꼴로 보여줬다 (`@fontsource/victor-mono`). VSCode 기본 스타일과 달라서 기울임을 빼고 VSCode 기본 글꼴 Menlo 16px로 바꿨다 (#22에서 바뀜). 그래서 지금 코드에는 `ITALIC_TOKEN_COLORS`와 글꼴 기다리기가 없다.
- 하이라이트 언어도 처음엔 `javascript`, `typescript`뿐이었고, 지금은 jsx·tsx·json·css 등이 더 있다 (#10·#11에서 바뀜).
- 색상 테마 바꾸기(Monokai 등)는 아직 없다. `createTheme()`이 Dark Modern 하나만 만든다.
