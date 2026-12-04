# #11 파일 아이콘·파비콘·AI 버튼 아이콘 만들기

- 이슈: #11 · 담당: 영서 · 작성일: 2026-12-04

## 한 줄 요약

파비콘·앱 로고·Claude Code·Codex 아이콘을 상표 로고와 다르게 직접 그리고, 확장자별 파일 아이콘을 늘리고, 왼쪽 아이콘(액티비티 바)을 VSCode와 같은 24px로 맞췄다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | 브라우저 탭 파비콘, Welcome 탭 로고, 에디터 오른쪽 위 Claude Code·Codex 버튼, 액티비티 바의 Claude Code·Containers 아이콘 |
| 새 컴포넌트 | `AppLogoIcon` — 파비콘과 같은 앱 로고 (VSCode 리본 느낌, 모양은 다름) |
| 새 컴포넌트 | `ClaudeCodeIcon` — 같은 굵기 광선 8개로 그린 주황 햇살 |
| 새 컴포넌트 | `CodexIcon` — 구름 안에 터미널 프롬프트 `>_` |
| 새 컴포넌트 | `ReactFileIcon` — `.jsx`·`.tsx` 파일의 원자 모양 아이콘 |
| 바뀐 것 | `fileTypes.ts` — tsx·jsx·java·py·sql·yaml 확장자 추가 |
| 바뀐 것 | `FileIcon` — React 파일이면 글자 대신 `ReactFileIcon`을 그림 |
| 바뀐 것 | `ActivityBar.module.css` 등 — Codicon 크기 선택자 수정 (아래) |
| 파일 | `frontend/public/favicon.svg` |

- 아이콘 위치: `frontend/src/vscode/icons/` (#28에서 `components/icons/`에서 옮김)
- Codicon: VSCode가 쓰는 아이콘 글꼴. `<i className="codicon codicon-files" />`처럼 클래스 이름으로 그린다.

## 흐름

```
파일 이름 (예: App.tsx)
 → FileIcon
 → getFileType(파일 이름): 마지막 '.' 뒤 확장자로 FILE_TYPES에서 찾기   (없으면 PLAIN_TEXT '≡')
 → iconText가 REACT_ICON이면 ReactFileIcon(SVG), 아니면 글자('TS', '{}', 'M↓' ...)를 iconColor로
 → 화면: 탐색기·탭·브레드크럼·Command Palette에 같은 아이콘
```

## 핵심 컴포넌트·함수

### `getFileType(fileName)` (`fileTypes.ts`)

- 하는 일: 확장자 하나로 에디터 언어(`languageId`), 상태바 언어 이름(`languageLabel`), 아이콘 글자·색을 한꺼번에 정한다.
- 왜: 탐색기·탭·에디터·상태바가 같은 표를 보게 해서, 확장자를 하나 추가하면 네 곳이 같이 바뀐다.

```ts
export function getFileType(fileName: string): FileType {
  const extension = fileName.split('.').pop() ?? ''
  return FILE_TYPES[extension] ?? PLAIN_TEXT
}
```

### `ReactFileIcon`

- 하는 일: `.jsx`·`.tsx` 파일의 원자 모양을 SVG로 그린다.
- 왜: 글꼴에 ⚛ 글자가 없어서 글자 아이콘으로는 그릴 수 없다.

### Codicon 크기 선택자

- 하는 일: 액티비티 바 아이콘을 24px로 키운다.
- 왜 `[class*='codicon-']`까지 쓰나: Codicon CSS와 Monaco가 함께 넣는 codicon.css의 `.codicon[class*='codicon-']`(16px) 규칙이 나중에 로드돼 `.item .codicon`을 덮어썼다. 선택자를 더 구체적으로 써야 이긴다.

```css
.item :global(.codicon[class*='codicon-']),
.activeItem :global(.codicon[class*='codicon-']) {
  font-size: 24px;
}
```

## 다른 사람이 쓰는 법

- 파일 아이콘: `<FileIcon fileName="memo.md" />`. 새 확장자는 `fileTypes.ts`의 `FILE_TYPES`에 한 줄 추가.
- 아이콘 컴포넌트는 `size`(기본 16)를 받는다: `<ClaudeCodeIcon size={22} />`
- Codicon 크기를 바꿀 때는 `:global(.codicon[class*='codicon-'])`로 쓴다. `.codicon`만 쓰면 16px로 덮인다. (`StatusBar`, `TitleBar`, `NewsTerminal`도 같은 방식)

## 헷갈리기 쉬운 것

- **`:global(...)`**: CSS Modules는 클래스 이름을 바꿔 버리는데, `codicon`은 라이브러리 클래스라 바꾸면 안 된다. `:global`로 감싸면 이름을 그대로 둔다.
- **Claude Code 아이콘이 회색인 이유**: 액티비티 바에서는 다른 아이콘과 맞추려고 `grayscale` 필터를 씌우고, 가리키면 원래 주황색이 보인다.

## 한계·다음 이슈

- Containers 아이콘을 누르면 "No containers are running." 안내만 보인다.
- 액티비티 바 배지는 이때 숫자가 고정돼 있었다 → #21에서 저장 안 한 파일 수로 바꾸고 확장·톱니바퀴 배지는 지움.
