# #71 아이콘 테마를 고를 수 없다 (Seti / Material)

- 이슈: #71 · 담당: 영서 · 작성일: 2026-12-10

## 한 줄 요약

설정 모달 Appearance > File Icon Theme에서 Seti(기본, 파일에만 글자 아이콘)와 Material Icon Theme(파일·폴더 모두 그림 아이콘)를 고를 수 있고, 새로고침해도 남는다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | 설정 모달 Appearance에 File Icon Theme. Material이면 탐색기 파일·폴더, 탭, 검색, Command Palette 아이콘이 Material 그림으로 |
| 패키지 | `material-icon-theme` 5.41.0 (MIT) — 아이콘 SVG와 이름표(`material-icons.json`) |
| 새 파일 | `materialIcons.ts` — 파일·폴더 이름으로 아이콘 SVG 주소를 찾는다 |
| 새 훅 | `useIconTheme.ts` — `ICON_THEMES`, `MaterialIconsContext`, `useMaterialIcons`, `useLoadedMaterialIcons` |
| 바뀐 것 | `FileIcon` — Material이면 그림 아이콘. 새 `FolderIcon` — Material일 때만 폴더 아이콘 |
| 바뀐 것 | `ExplorerView` — 폴더 화살표 옆에 `FolderIcon` / `Workbench` — `iconTheme` 저장(`readme.iconTheme`), Provider |

## 흐름

```
사용자: 설정 모달 → Appearance → File Icon Theme → Material Icon Theme
 → Workbench: setIconTheme('material') (브라우저에 저장)
 → useLoadedMaterialIcons: materialIcons.ts와 이름표를 그때 받음 (처음 한 번만)
 → MaterialIconsContext에 아이콘 찾기 함수를 넣음
 → FileIcon·FolderIcon: 이름으로 SVG 주소를 찾아 <img>로 그림
   (받는 중이거나 Seti면 원래 글자 아이콘)
```

## 핵심 컴포넌트·함수

### `materialIcons.ts`의 아이콘 찾기

- 하는 일: VSCode와 같은 순서로 찾는다. 파일 이름 전체(`package.json` → nodejs) → 긴 확장자부터(`vite.config.ts` → config.ts → ts) → 언어 → 기본 파일 아이콘. 폴더는 이름 → 없으면 기본 폴더 아이콘(한글 폴더 포함).
- 왜: 패키지의 이름표가 VSCode 아이콘 테마 파일이라, VSCode가 고르는 방식 그대로 따라야 같은 아이콘이 나온다.

### 나눠 받기 (`import()`와 `?url&no-inline`)

- 하는 일: Material 관련 코드·이름표(gzip 61KB)·아이콘 주소 목록(gzip 20KB)은 Material을 고를 때만 받는다. SVG는 화면에 나온 아이콘만 하나씩 받는다.
- 왜: 아이콘이 1,261개다. 작은 SVG는 Vite가 자바스크립트 안에 글자로 넣는데(`no-inline`이 없으면), 그러면 Seti만 쓰는 사람도 전부 받게 된다.

```ts
const ICON_URLS = import.meta.glob<string>(
  '/node_modules/material-icon-theme/icons/*.svg',
  { eager: true, query: '?url&no-inline', import: 'default' },
)
```

## 다른 사람이 쓰는 법

- 파일 아이콘은 `<FileIcon fileName="..." />`만 쓰면 아이콘 테마를 따라간다. 폴더 아이콘은 `<FolderIcon folderName isOpen />`.

## 헷갈리기 쉬운 것

- `import('./materialIcons')`: 맨 위 `import`와 달리 실행 중에 파일을 받는다. 빌드하면 따로 떨어진 파일이 된다.
- `import.meta.glob`: Vite 기능. 경로 패턴에 맞는 파일을 한 번에 가져온다.

## 한계·다음 이슈

- 밝은 테마에서도 어두운 테마용 Material 아이콘을 쓴다 (패키지의 `light` 아이콘은 아직 안 씀).
- MIT 라이선스 고지(저작권 문구)를 배포 화면이나 문서 어딘가에 적어야 한다 → 배포 전에 정한다.
- `tech-blog`·`techfeed` 같은 폴더는 맞는 아이콘이 없어 기본 폴더 아이콘이다.
