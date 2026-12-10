# #134 설정·마이페이지가 모달이 아니라 에디터 탭으로 열린다

- 이슈: #134 · 담당: 영서 · 작성일: 2026-12-10

## 한 줄 요약

설정(⌘,·톱니바퀴)과 마이페이지(계정 메뉴)가 에디터 탭 대신 VSCode Profiles 편집 창처럼 화면 위에 크게 뜨는 모달로 열린다. 안쪽 디자인은 그대로다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | 뒤 화면을 어둡게 덮는 큰 창. 제목 줄(아이콘 + Settings / My Page), 오른쪽 최대화·닫기 버튼 |
| 새 컴포넌트 | `ModalEditor` — 설정·마이페이지가 같이 쓰는 모달 틀 |
| 바뀐 것 | `Workbench` — `openModal`(settings·myPage) 상태로 모달 하나만 그린다. ⌘,·Themes·My Page가 모달을 연다 |
| 바뀐 것 | `useEditorTabs` — `SETTINGS_TAB_ID`·`MY_PAGE_TAB_ID` 삭제, `isFileTab`은 Welcome만 뺀다 |
| 바뀐 것 | `EditorArea`·`EditorTabs` — 설정·마이페이지 탭 그리기 삭제. `EditorArea`는 `fontSize`·`colorTheme`만 받는다 |
| 바뀐 것 | `Dialog` — Esc를 창 요소에서 받고 `stopPropagation`. 모달 위에 뜬 탈퇴 확인 창에서 Esc를 누르면 확인 창만 닫힌다 |

## 흐름

```
사용자: ⌘, / 톱니바퀴 Settings / Themes > Color Theme
 → Workbench: setOpenModal({ kind: 'settings', section })
 → ModalEditor(Settings) 안에 SettingsPage(initialSection = section)
사용자: 계정 메뉴 → 닉네임 > My Page
 → setOpenModal({ kind: 'myPage' }) → ModalEditor(My Page) 안에 MyPage
닫기: × / Esc / 어두운 바깥 클릭 → setOpenModal(undefined)
최대화 버튼 → 여백 없이 창 전체 (다시 누르면 원래 크기)
마이페이지 → Delete Account → Dialog가 모달 위에 뜸
 → Esc·바깥 클릭: Dialog만 닫힘 (Dialog가 Esc를 멈춤) → 한 번 더 Esc: 모달 닫힘
```

## 핵심 컴포넌트·함수

### `ModalEditor`

- 하는 일: 제목 줄과 최대화·닫기 버튼이 있는 큰 창. 안쪽 내용은 `children`으로 받는다.
- 왜: 설정과 마이페이지가 같은 모양이라 틀 하나를 같이 쓴다.
- 열리자마자 창에 포커스를 주고 `tabIndex={-1}`을 둬서, 창 안 빈 곳을 눌러도 Esc가 계속 먹는다.

```tsx
<ModalEditor icon="settings-gear" title="Settings" onClose={closeModal}>
  <SettingsPage key={openModal.section} initialSection={openModal.section} ... />
</ModalEditor>
```

### `Dialog`의 Esc

- 하는 일: 전에는 `window`에 Esc를 등록했다. 이제는 창 요소의 `onKeyDown`에서 받고 `event.stopPropagation()`으로 멈춘다.
- 왜: 탈퇴 확인 창은 마이페이지 모달 안에 그려진다. Esc가 모달까지 올라가면 확인 창과 모달이 같이 닫힌다.

## 다른 사람이 쓰는 법

- 다른 큰 화면도 모달로 띄우려면 `<ModalEditor icon="..." title="..." onClose={...}>내용</ModalEditor>`로 감싼다. 안쪽 내용은 남은 높이를 다 쓰고, 넘치면 내용 쪽에서 스크롤한다.

## 헷갈리기 쉬운 것

- `children`: `<ModalEditor>`와 `</ModalEditor>` 사이에 넣은 내용이 props로 들어온다.
- z-index 순서: 메뉴(100) < 모달(150) < 확인 창·선택창·Command Palette(200).

## 한계·다음 이슈

- 노션 「와이어 프레임 & 화면 정의서」 P-09·P-13에는 아직 "에디터 탭"으로 적혀 있다. 모달로 바꿔 적어야 한다.
- 모달 크기·위치는 기억하지 않는다 (최대화도 다시 열면 원래 크기).
