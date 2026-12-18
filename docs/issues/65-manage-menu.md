# #65 톱니바퀴 메뉴가 열리지 않는다

- 이슈: #65 · 담당: 영서 · 작성일: 2026-12-10

## 한 줄 요약

왼쪽 아래 톱니바퀴를 누르면 VSCode Manage 메뉴처럼 위로 메뉴가 열리고, Settings·Themes·Command Palette로 이동할 수 있다. (비로그인 메뉴)

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | 톱니바퀴 메뉴: Command Palette... / Settings / Themes > Color Theme·Folder Structure Theme·File Icon Theme / Sign In·Sign Up |
| 새 훅·함수 | `getManageMenuItems` — 메뉴 항목 목록 (ActivityBar.tsx) |
| 바뀐 것 | `ContextMenu` — `opensUpward`: y를 메뉴 아래쪽 끝으로 보고 위로 연다. 하위 메뉴도 아래쪽을 맞춘다 |
| 바뀐 것 | `SettingsPage` — `initialSection`으로 처음 목차를 정한다. `EditorArea`가 `key`로 다시 그린다 |
| 바뀐 것 | `Workbench` — `openSettings(section)` |

## 흐름

```
사용자: 톱니바퀴 클릭
 → ActivityBar: 버튼 위치로 ContextMenu(opensUpward)
사용자: Themes > Color Theme
 → onOpenSettings('Appearance') → Workbench: settingsOpenRequest { section, id+1 } + 설정 탭 열기
 → SettingsPage key가 바뀌어 Appearance 목차로 처음부터 그림
```

## 로그인 메뉴 (두 번째 PR)

- 로그인하면 맨 아래 두 줄이 Sign In·Sign Up → **Friends·Sign Out**으로 바뀐다 (와이어프레임 P-07).
- `ActivityBar`가 `isSignedIn`·`onSignOut`을 받고, `getManageMenuItems`가 `isSignedIn`에 따라 두 줄을 고른다.
- Sign Out → `useAuth.signOut` → `POST /api/public/auth/logout` → 비로그인 상태 (메뉴가 다시 Sign In·Sign Up).

```
사용자: 톱니바퀴 → Sign Out
 → Workbench: auth.signOut()
 → api/member.ts logout: POST /api/public/auth/logout (쿠키 삭제)
 → authState = signedOut → 톱니바퀴 메뉴가 Sign In·Sign Up으로
```

## 헷갈리기 쉬운 것

- 톱니바퀴 클릭에서 `event.stopPropagation()`을 하는 이유: 메뉴는 "창 아무 곳이나 누르면 닫기"를 듣고 있어서, 여는 클릭이 그대로 올라가면 바로 닫힐 수 있다.

## 한계·다음 이슈

- Sign In은 로그인 선택창(#73), Sign Out은 로그아웃(#74)에 연결했다.
- Sign Up은 회원가입(#75), Friends는 마이페이지 친구 항목(#81)이 생기면 연결한다. 지금은 눌러도 메뉴만 닫힌다.
- Folder Structure Theme·File Icon Theme은 지금 Appearance 목차로만 간다 (#70·#71에서 설정 항목 추가).
