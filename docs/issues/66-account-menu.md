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

## 한계·다음 이슈

- 항목을 눌러도 메뉴만 닫힌다. 로그인 선택창(#73)·구글 로그인(#76)이 생기면 연결한다.
- 로그인 메뉴(닉네임 하위 메뉴: My Page·Subscribed Keywords·Friends·Sign Out)는 로그인(#74) 뒤에 이 이슈에서 마저 한다.
