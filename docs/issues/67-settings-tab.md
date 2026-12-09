# #67 설정 탭이 없다

- 이슈: #67 · 담당: 영서 · 작성일: 2026-12-10

## 한 줄 요약

⌘,(Ctrl+,)로 VSCode Settings 모양의 설정 탭이 에디터 탭으로 열리고, 글자 크기·Title Bar Style·Z 키 방식·Reset Layout을 바꿀 수 있다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | Settings 탭: 위쪽 검색, 왼쪽 목차(Commonly Used·Window·Editor), 오른쪽 설정 목록 |
| 새 컴포넌트 | `SettingsPage` — 설정 목록. `FontSizeInput` — 입력 중 범위 밖 숫자를 허용하는 글자 크기 입력칸 |
| 바뀐 것 | `useEditorTabs` — `SETTINGS_TAB_ID`, `isFileTab`(Welcome·설정이 아닌 파일 탭인지) |
| 바뀐 것 | `Workbench` — `fontSize`·`platform` 상태, ⌘, 단축키, `resetLayout` |
| 바뀐 것 | `NewsEditor` — `fontSize` prop (줄 높이는 1.5배) / `useResizableSize` — `reset` / `useWorkbenchLayout` — `showAllParts` |

## 흐름

```
사용자: ⌘, 누름
 → Workbench: openTab(SETTINGS_TAB_ID)
 → EditorArea: SettingsPage를 그림
사용자: Font Size 22 입력
 → setFontSize(22) → 파일 탭의 NewsEditor options.fontSize = 22
사용자: Reset Layout
 → 사이드바·터미널·AI agent 창 크기를 처음으로, 닫은 창은 다시 열기
```

## 다른 사람이 쓰는 법

- 설정을 하나 더하려면 `getSettingItems`에 `{ sections, title, description, control }`을 추가하고, 값은 `SettingsValues`로 Workbench에서 받는다.
- 색 테마(#68)·폴더 구조 테마(#70)·아이콘 테마(#71)는 Appearance 목차를 추가해 여기에 넣는다.

## 한계·다음 이슈

- 새로고침하면 설정이 처음으로 돌아간다 (#72에서 브라우저에 저장).
- Chrome은 ⌘,를 브라우저 설정 단축키로 먼저 가져갈 수 있다. 톱니바퀴 메뉴(#65)의 Settings로도 열 수 있게 한다.
