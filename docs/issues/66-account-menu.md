# #66 계정 메뉴가 열리지 않는다

- 이슈: #66 · 담당: 영서 · 작성일: 2026-12-10

## 한 줄 요약

왼쪽 아래 계정 아이콘을 누르면 VSCode Accounts 메뉴처럼 위로 메뉴가 열린다. (비로그인 메뉴: Sign in with Email / Sign in with Google / Sign Up)

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | 계정 아이콘 → 위로 열리는 메뉴 |
| 바뀐 것 | `ActivityBar` — 계정·톱니바퀴 메뉴를 `openMenu` 하나로 관리 (한 번에 하나만 열림), `toggleMenu` |
| 새 값 | `ACCOUNTS_MENU_ITEMS` — 비로그인 계정 메뉴 항목 |

## 흐름

```
사용자: 계정 아이콘 클릭
 → toggleMenu('accounts'): 같은 메뉴가 열려 있으면 닫기, 아니면 버튼 옆에 위로 열기
 → ContextMenu(opensUpward, ACCOUNTS_MENU_ITEMS)
```

## 로그인 메뉴 (두 번째 PR)

- 로그인하면 메뉴가 `닉네임 (Email) >` 한 줄이 되고, 마우스를 올리면 하위 메뉴(My Page·Subscribed Keywords·Friends·Sign Out)가 열린다 (와이어프레임 P-08b, VSCode Accounts 메뉴의 `계정 (GitHub) >` 모양).
- `ActivityBar`가 `accountName`(로그인한 닉네임)을 받고, `getAccountsMenuItems`가 닉네임이 있으면 로그인 메뉴를 만든다.
- Sign Out은 톱니바퀴 메뉴(#65)와 같은 `onSignOut`을 부른다.

```
사용자: 로그인 → 계정 아이콘 클릭
 → ContextMenu: '프론트테스터 (Email) >'
사용자: 닉네임 줄에 마우스 → Sign Out
 → auth.signOut() → POST /api/public/auth/logout → 메뉴가 비로그인 항목으로
```

## 한계·다음 이슈

- Sign in with Email은 로그인 선택창 이메일 단계(#73), Sign Out은 로그아웃(#74)에 연결했다.
- Sign in with Google(#76)·Sign Up(#75)·My Page(#77)·Subscribed Keywords(#78)·Friends(#81)는 그 기능이 생기면 연결한다. 지금은 눌러도 메뉴만 닫힌다.
- 가입 방식 표시는 지금 `(Email)`로 고정이다. 구글 로그인(#76) 때 회원 정보에 가입 방식이 오면 `(Google)`도 보여 준다.
