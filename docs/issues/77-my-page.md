# #77 마이페이지에서 내 정보를 볼 수 없다

- 이슈: #77 · 담당: 영서 · 작성일: 2026-12-10

## 한 줄 요약

계정 메뉴 → 닉네임 → My Page를 누르면 설정 탭과 같은 모양의 My Page 탭이 열리고, 이메일(가입 방식)을 보고 닉네임을 바꿀 수 있다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | My Page 탭: 왼쪽 목차(Profile), 오른쪽 Email(읽기 전용)·Nickname(입력칸 + Save) |
| 새 컴포넌트 | `MyPage` — 마이페이지 탭. `NicknameForm` — 닉네임 입력칸과 저장 결과 |
| 새 값 | `MY_PAGE_TAB_ID` (`useEditorTabs`) — 마이페이지 탭 id. `isFileTab`에서 뺀다 |
| api | `PATCH /api/members/me/nickname` — 바꾼 내 정보를 돌려준다 |
| 바뀐 것 | `useAuth` — `changeNickname`: 성공하면 내 정보를 바꿔 계정 메뉴 닉네임도 바뀐다 |
| 바뀐 것 | `api/client.ts` `toErrorMessage` — 칸별 이유(`errors`)는 입력값 검사 실패(`INVALID_INPUT_EXCEPTION`)일 때만 쓴다 |
| 바뀐 것 | `ActivityBar` — 계정 하위 메뉴 My Page 연결 / `EditorTabs` — My Page 탭 이름·아이콘 |

## 흐름

```
사용자: 계정 아이콘 → 닉네임 (Email) > → My Page
 → Workbench: editorTabs.openTab(MY_PAGE_TAB_ID)
 → EditorArea: MyPage(member = 로그인한 내 정보)
사용자: 닉네임 고치고 Enter 또는 Save
 → NicknameForm.save: 2~10자 검사
 → useAuth.changeNickname → PATCH /api/members/me/nickname
 → 성공: authState의 member가 새 정보로 → 입력칸·계정 메뉴에 새 닉네임
 → 실패: 입력칸 아래 빨간 글자 (일주일 안에 또 바꾸면 "...(2026-12-17 09:42부터 가능)")
비로그인으로 바뀌면 (Sign Out)
 → MyPage: "로그인하면 내 정보를 볼 수 있습니다..." 안내
```

## 핵심 컴포넌트·함수

### `MyPage`

- 하는 일: 설정 탭과 같은 CSS(`SettingsPage.module.css`)로 목차와 항목을 그린다.
- 왜: 와이어프레임 P-13이 "설정 탭과 같은 모양의 에디터 탭"이다. CSS를 같이 쓰면 두 탭이 똑같이 보인다.

### `NicknameForm`의 `key={member.nickname}`

- 하는 일: 닉네임이 바뀌면 입력칸 컴포넌트를 새로 만든다.
- 왜: 입력칸 글자(`draft`)는 처음 값만 props에서 받는다. 저장 성공 뒤 새 닉네임으로 다시 시작하려면 key를 바꾼다.

### `toNicknameErrorMessage()`

- 하는 일: 일주일 안에 또 바꾸면 서버가 주는 `changeableAt`을 문장 뒤에 붙인다.

```ts
const changeableAt = toErrorResponse(error)?.errors?.changeableAt
const readableTime = changeableAt.replace('T', ' ').slice(0, 16)
return `${toErrorMessage(error)} (${readableTime}부터 가능)`
```

## 헷갈리기 쉬운 것

- `<form onSubmit>` + `event.preventDefault()`: 입력칸에서 Enter를 누르면 form이 제출된다. 브라우저 기본 동작(페이지 새로고침)을 막고 저장만 한다.

## 한계·다음 이슈

- 목차는 Profile 하나다. 구독 키워드(#78)·친구(#81)·계정(회원 탈퇴, #79)이 생기면 늘어난다.
- 가입 방식은 `(Email)`로 고정이다. 구글 로그인(#76) 때 내 정보에 가입 방식이 오면 바꾼다.
