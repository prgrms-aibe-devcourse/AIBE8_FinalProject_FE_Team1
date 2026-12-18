# #49 접속한 OS에 맞는 타이틀바가 없다 (Mac 신호등·☰ / Windows 메뉴바·창 버튼)

- 이슈: #49 · 담당: 영서 · 작성일: 2026-12-07

## 한 줄 요약

접속한 OS를 알아내서 Mac은 신호등 + ☰, Windows는 메뉴바 + `_ □ X` 타이틀바를 보여주고, 화면의 단축키 표기도 ⌘ / Ctrl로 바꿨다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | Mac: 타이틀바 왼쪽에 신호등 + ☰ / Windows: 앱 로고 + File~Help 메뉴바, 오른쪽 끝에 `_ □ X` (닫기에 마우스를 올리면 빨강) |
| 새 함수 | `platform.ts` — `detectPlatform()`(OS 알아내기), `formatShortcut()`(단축키 표기 바꾸기) |
| 새 훅 | `usePlatform.ts` — `PlatformContext`, `usePlatform()`, `useShortcutFormatter()` |
| 바뀐 것 | `Workbench` — OS를 state로 두고 `PlatformContext.Provider`로 화면 전체를 감쌌다 |
| 바뀐 것 | `TitleBar`·`ActivityBar`·`EditorTabs`·`EditorArea`·`Panel`·`SecondarySideBar` — 단축키를 `'Cmd+Shift+P'` 모양으로 적고 화면에서 바꿔 보여준다 |

## 흐름

```
접속
 → Workbench: useState(detectPlatform) — 브라우저가 알려주는 OS 이름에 mac이 있으면 'mac', 아니면 'windows'
 → <PlatformContext.Provider value={platform}>로 화면 전체를 감쌈
 → TitleBar: usePlatform()으로 꺼내서 Mac / Windows 모양을 고름
 → 각 버튼: useShortcutFormatter()로 'Cmd+J' → Mac '⌘J' / Windows 'Ctrl+J'
```

## 핵심 컴포넌트·함수

### `formatShortcut(shortcut, platform)`

- 하는 일: `'Cmd+Shift+P'`를 Mac `'⇧⌘P'`, Windows `'Ctrl+Shift+P'`로 바꾼다.
- 왜: VSCode는 OS마다 보조 키 순서와 쓰는 법이 다르다. Mac은 `⌃⌥⇧⌘` 순서로 기호를 붙이고, Windows는 `Ctrl+Shift+Alt` 순서로 `+`를 넣는다. Mac의 Cmd는 Windows에서 Ctrl이다.

### `PlatformContext` / `usePlatform()`

- 하는 일: OS 값을 화면 어디서든 꺼내 쓰게 한다.
- 왜 Context: 단축키를 보여주는 컴포넌트가 6개다. props로 한 단계씩 넘기면 중간 컴포넌트마다 platform을 받아 넘겨야 한다. 설정 탭(#67)에서 Title Bar Style을 바꾸면 Provider 값만 바꾸면 된다.

```tsx
const [platform] = useState(detectPlatform)
<PlatformContext.Provider value={platform}> ... </PlatformContext.Provider>
```

## 다른 사람이 쓰는 법

- 화면에 단축키를 보여줄 때는 기호를 직접 쓰지 말고 `const shortcut = useShortcutFormatter()` → `shortcut('Cmd+Shift+P')`.
- 여러 번 누르는 단축키는 띄어 쓴다: `shortcut('Cmd+K Cmd+T')` → `⌘K ⌘T` / `Ctrl+K Ctrl+T`.

## 헷갈리기 쉬운 것

- `useState(detectPlatform)`: 함수를 호출하지 않고(괄호 없이) 넘기면 처음 그릴 때 한 번만 실행된다.
- `composes: titleBar`(CSS Modules): 다른 클래스의 스타일을 그대로 가져오고 일부만 바꾼다.

## 한계·다음 이슈

- 메뉴 이름을 눌러도 아직 열리지 않는다 → #50
- 신호등·창 버튼은 모양만 있다 (웹 페이지는 브라우저 창을 닫거나 줄일 수 없다).
- 설정 탭에서 OS 모양 바꾸기 → #67
- Windows 화면은 `detectPlatform`을 잠깐 `'windows'`로 바꿔서 확인했다. 실제 Windows PC에서는 아직 열어 보지 않았다.
