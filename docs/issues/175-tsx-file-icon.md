# #175 .tsx, .jsx 파일이 Seti 아이콘 테마에서 기본 아이콘으로 보임

- 이슈: #175 · 담당: 태민 · 작성일: 2026-12-21

## 한 줄 요약

Seti 아이콘 테마에서 .tsx, .jsx 파일이 VSCode처럼 React 아이콘으로 보인다. React, Next.js 폴더 구조 테마의 뉴스 파일, App.tsx, main.tsx, layout.tsx, page.tsx가 모두 해당한다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | Seti에서 .tsx, .jsx 파일 아이콘이 기본 파일 아이콘에서 React 아이콘으로 바뀜 |
| 바뀐 것 | `fileTypes.ts`: .tsx의 languageId를 `typescriptreact`, .jsx를 `javascriptreact`로 (VSCode 언어 이름) |
| 바뀐 것 | `NewsEditor.tsx`: Monaco에 VSCode 이름으로 언어를 등록하고, Shiki tsx, jsx 문법에 같은 이름을 별명으로 붙여 불러옴 |

## 흐름

```
탐색기에 파일이 그려짐
 → FileIcon: getFileType(fileName).languageId
 → findSetiIcon(fileName, languageId)
     ① 파일 이름 → ② 확장자 → ③ languageId 순서로 매핑표를 찾는다
     Seti 매핑표에는 tsx, jsx 확장자가 없어서 ③에서 찾는다
 → languageIds['typescriptreact'] = '_react' → React 아이콘
   (전에는 languageId가 'tsx'라 ③에서도 못 찾아 기본 아이콘이었다)

파일을 열고 Z
 → EditorArea → NewsEditor: Monaco 모델 언어를 'typescriptreact'로
 → shikiToMonaco가 같은 이름의 Shiki 문법(tsx 문법의 별명)으로 색을 칠한다
```

## 핵심 컴포넌트·함수

### `fileTypes.ts`의 languageId

- 하는 일: 확장자마다 에디터 언어와 아이콘을 찾을 언어 이름을 정한다.
- 왜: Seti, Material 매핑표는 VSCode에서 가져온 원본이라 VSCode 언어 이름으로 아이콘을 찾는다. 이름을 매핑표에 맞추고 매핑표는 손대지 않는다.

```ts
tsx: {
  languageId: 'typescriptreact',
  languageLabel: 'TypeScript JSX',
},
```

### `loadVscodeNamedLanguages()` (NewsEditor.tsx)

- 하는 일: Shiki의 tsx, jsx 문법을 불러와 VSCode 이름을 별명으로 붙인다.
- 왜: Shiki는 이 문법을 'tsx', 'jsx'로만 안다. `shikiToMonaco`는 Shiki가 아는 이름(별명 포함)과 Monaco에 등록한 이름이 같은 언어만 색칠해서, 별명이 없으면 .tsx 파일에 색이 안 칠해진다.

```ts
const { default: grammars } = await bundledLanguages[shikiId]()
return grammars.map((grammar) =>
  grammar.name === shikiId
    ? { ...grammar, aliases: [...(grammar.aliases ?? []), vscodeId] }
    : grammar,
)
```

## 헷갈리기 쉬운 것

- **Shiki 문법 별명(aliases)**: 문법 하나를 여러 이름으로 부를 수 있게 하는 칸이다. 'tsx' 문법에 'typescriptreact'를 붙이면 두 이름 모두 같은 문법으로 색칠한다. `createHighlighter`에 이름 문자열 대신 문법 객체를 넘겨야 붙일 수 있어서 `shiki/langs`의 `bundledLanguages`로 문법을 직접 불러온다.
- **Material은 왜 전에도 맞았나**: Material 매핑표에는 확장자 `tsx`, `jsx`가 있어서 languageId를 보기 전에 찾았다. Seti 매핑표에는 확장자가 없어서 languageId까지 내려갔다.
- **상태바 언어 이름**: `languageLabel`('TypeScript JSX')을 쓰므로 languageId가 바뀌어도 그대로다.

## 한계·다음 이슈

- 화면에서 비교한 에디터 내용은 뉴스 파일(배열과 객체)뿐이다. JSX 태그가 들어간 내용은 화면으로 보지 않았다. 같은 tsx 문법을 쓰므로 색은 같아야 한다.
- 앞으로 fileTypes.ts에 확장자를 더할 때도 languageId는 VSCode 언어 이름으로 쓴다.
