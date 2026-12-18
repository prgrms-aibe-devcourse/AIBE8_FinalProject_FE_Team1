# #159 Seti 파일 아이콘이 실제 VSCode와 다르다 (Py·G·M↓ 글자)

- 이슈: #159 · 담당: 영서 · 작성일: 2026-12-18

## 한 줄 요약

기본 파일 아이콘 테마(Seti)가 실제 VSCode와 같은 아이콘 폰트로 그려진다. `.py`는 파이썬 로고, `.gradle`은 코끼리, `README.md`는 ⓘ.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | 탐색기·탭·경로 표시줄·검색·Command Palette의 Seti 아이콘이 VSCode와 같은 모양·색 |
| 화면 | 밝은 색 테마(Light Modern, 밝은 추가 테마)에서는 Seti의 light 색 |
| 새 파일 | `vscode/icons/seti/` — VSCode 저장소에서 그대로 가져온 `seti.woff`(아이콘 폰트), `vs-seti-icon-theme.json`(매핑표), `LICENSE.md`(MIT 고지) |
| 새 함수 | `findSetiIcon(fileName, languageId)` (`vscode/setiIcons.ts`) — 파일 이름으로 폰트 글자와 색을 찾는다 |
| 바뀐 것 | `FileIcon` — 글자(`Py`, `G`) 대신 Seti 폰트 글자를 그린다 |
| 지운 것 | `fileTypes.ts`의 `iconText`·`iconColor`, `REACT_ICON`, `icons/ReactFileIcon.tsx` (Seti 폰트에 React 아이콘이 있다) |

## 흐름

```
탐색기가 FileIcon('build.gradle')을 그림
 → Material 테마면 Material 그림 (그대로)
 → 아니면 findSetiIcon('build.gradle', 'groovy')
   파일 이름 → 긴 확장자부터 → 언어 → 기본 아이콘 순서로 매핑표를 찾음 (VSCode와 같은 순서)
   → _gradle → 글자 \E03C, 색 #519aba (밝은 테마 색도 같이)
 → 화면: seti 폰트로 글자 하나를 줄 글자 크기의 150%로 그림
   <html data-color-theme="light-modern">이면 CSS가 밝은 색으로 바꿈
```

## 핵심 컴포넌트·함수

### `findSetiIcon()`

- 하는 일: 매핑표에서 아이콘 이름을 찾고, 폰트 글자와 두 색(어두운·밝은)을 돌려준다
- 왜: 매핑표를 그대로 쓰면 새 확장자를 손으로 추가하지 않아도 VSCode와 똑같다. 찾는 순서는 Material(`materialIcons.ts`)과 같다

```ts
const associations = isLight ? [SETI_THEME.light, SETI_THEME] : [SETI_THEME]
```

### `FileIcon.module.css`의 `.setiIcon`

- 하는 일: `@font-face`로 seti 폰트를 불러 글자를 그린다. 색은 CSS 변수 `--seti-color`·`--seti-light-color`
- 왜: 색 테마가 바뀌어도 아이콘을 다시 계산하지 않고 CSS만 바뀐다

## 헷갈리기 쉬운 것

- 아이콘 폰트: 글자 자리에 그림이 들어 있는 폰트. `` 글자를 seti 폰트로 쓰면 빨간 J 그림이 나온다
- 매핑표에 색이 없는 아이콘(`_todo`)은 파일 이름과 같은 글자 색으로 그린다 (VSCode와 같다)

## 한계·다음 이슈

- 매핑표·폰트는 VSCode 저장소의 지금 버전이다. VSCode가 바꾸면 두 파일을 다시 받아 덮어쓴다 (Prettier 검사에서 빼 둠)
