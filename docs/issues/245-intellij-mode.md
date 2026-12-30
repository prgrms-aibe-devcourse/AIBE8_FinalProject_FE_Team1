# #245 IntelliJ 모양 화면 추가하기

- 이슈: #245 · 담당: 태민 · 작성일: 2026-12-30

## 한 줄 요약

설정의 `IDE`에서 `IntelliJ`를 고르면, 같은 기능을 IntelliJ처럼 보이는 화면으로 쓸 수 있다.

![⌥X를 누르는 동안 기사가 보이는 IntelliJ 화면](images/245-news.png)

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | 왼쪽 Project 창과 Commit 창(게임), 가운데 에디터, 오른쪽 AI Chat 창, 아래쪽 Terminal, Run, Find, Services 창 |
| 새 컴포넌트 | `IntellijWorkbench`: IntelliJ 화면의 전체 배치 |
| 새 컴포넌트 | `IdeFileEditor`: 뉴스와 코드를 IntelliJ 모양의 에디터로 보여 준다 |
| 새 컴포넌트 | `CommitToolWindow`: 바뀐 파일 목록처럼 보이고, 줄을 더블 클릭하면 게임이 열린다 |
| 새 컴포넌트 | `RunToolWindow`: 실행 버튼을 누르면 서버를 켠 것 같은 가짜 로그가 나오고, Stop으로 멈춘다 |
| 새 컴포넌트 | `ServicesToolWindow`: 컨테이너 목록처럼 보이고, `community` 줄이 자유게시판을 연다 |
| 메뉴 | 메인 메뉴, 단축키 안내, 문의하기가 VSCode 화면과 같은 `workbench.menuActions`로 동작한다 |
| 창 | Terminal 탭 여러 개와 크게 보기, Project 창 새로고침, 에디터 탭의 Close Other Tabs와 Close All Tabs, Plugins 검색, 비밀번호 변경 |
| 새 함수 | `useTerminals`: 터미널 목록. 두 화면이 같이 쓴다 |
| 새 함수 | `isDoubleClick`: 이어서 누른 클릭이 더블 클릭인지 판단한다 |
| 바뀐 것 | `useWorkbench`: 고른 화면(`ideMode`)을 브라우저에 저장한다 |
| 바뀐 것 | 설정에 `IDE` 항목이 생겼다. VSCode 화면에서 달라진 것은 이 항목뿐이다 |
| 바뀐 것 | `App`: `ideMode`를 보고 두 화면 중 하나를 그린다 |

서버 요청은 새로 만들지 않았다. 게시판(신고 포함), 채팅(1:1 대화방 포함), 뉴스, 게임은 VSCode 화면이 쓰는 코드를 같이 쓴다.

## 흐름

```
사용자: 설정에서 IDE를 IntelliJ로 바꿈
 → settingItems의 IDE 항목
 → useWorkbench의 changeIdeMode('intellij'): 고른 값을 브라우저에 저장
 → App: IntellijWorkbench를 그린다
 → 화면: 열린 탭과 로그인은 그대로이고 모양만 바뀜

사용자: Project 창에서 뉴스 파일을 더블 클릭
 → ProjectToolWindow → 탭이 열림
 → EditorPane → IdeFileEditor → useFileEditor: 보여 줄 내용을 정한다 (VSCode 화면과 같은 훅)
 → 화면: 평소에는 위장 코드, ⌥X를 누르는 동안 뉴스

사용자: 왼쪽 아래 Services 버튼 → community를 더블 클릭 (또는 Enter)
 → ServicesToolWindow → useWorkbench의 openCommunityList
 → 화면: 자유게시판 탭에 글 목록이 보임     (한 번 누르면 선택만 된다. mysql, redis는 모양만 있다)
```

## 핵심 컴포넌트·함수

### `App`

- 하는 일: 상태를 한 번 만들고, 고른 화면에 넘긴다.
- 왜: 두 화면이 같은 상태를 받으면 화면을 바꿔도 열린 탭과 로그인이 남는다.

```tsx
const workbench = useWorkbench()
return workbench.ideMode === 'intellij' ? (
  <IntellijWorkbench workbench={workbench} />
) : (
  <Workbench workbench={workbench} />
)
```

### `IdeFileEditor`

- 하는 일: `useFileEditor`가 정한 내용에 글꼴, 줄 간격, 실행 화살표만 입힌다.
- 왜: 뉴스를 보이고 숨기는 규칙을 두 번 만들지 않으려고.

### `isDoubleClick(clickCount)`

- 하는 일: 이어서 누른 횟수가 짝수면 더블 클릭으로 본다.
- 왜: 브라우저의 `dblclick`은 2번째 클릭에만 온다. 쉬지 않고 이어 누르면 4번째부터 오지 않는다.

```ts
return clickCount > 0 && clickCount % 2 === 0
```

## 다른 사람이 쓰는 법

- 새 상태와 동작은 `useWorkbench.ts`에 넣는다. 그러면 두 화면에서 모두 쓸 수 있다.
- 새 화면을 만들면 VSCode 쪽(`Workbench.tsx`)과 IntelliJ 쪽(`IntellijWorkbench.tsx`)에 각각 놓는다. 한쪽에만 놓으면 다른 화면에서는 보이지 않는다.
- 단축키를 더하면 `shortcuts.ts`의 화면별 목록에 적는다. 도움말과 단축키 안내 창에 같이 나온다.
- 도구 줄이나 창 머리글의 버튼에 `onClick`을 넣지 않으면 저절로 눌리지 않고, 마우스를 올리면 "개발 중"이 보인다. 위장이 깨지지 않게 색은 흐리게 하지 않는다.
- 새 아이콘과 글꼴을 가져오면 `src/intellij/LICENSES.md`에 출처를 적는다.

## 헷갈리기 쉬운 것

- `App.tsx`에서 `IntellijWorkbench`는 `Workbench` 아래에서 import한다. CSS가 import한 순서대로 실려서, 순서를 바꾸면 VSCode 화면의 아이콘 크기가 달라진다.
- 메뉴 View의 Search는 아래쪽 Find 창을, Extensions는 왼쪽 Commit 창(게임)을 연다. IntelliJ 화면에는 그 이름의 창이 없어서다.
- 이슈에는 주소에 `?ide=intellij`를 붙인다고 적혀 있지만, 지금은 설정에서 고른다. 고른 모양은 새로고침해도 남는다.
- 이슈에서 이번에 하지 않는다고 한 게임, 채용공고, 친구, 설정도 들어갔다. 두 화면이 상태와 동작을 같이 쓰게 되어 모양만 만들면 됐기 때문이다.

## 한계·다음 이슈

- 화면 모양을 바꾸면 게시판에 쓰던 글은 사라진다. 화면을 새로 그리기 때문이다.
- 터미널을 크게 보는 동안에는 메뉴의 View → Explorer를 골라도 Project 창이 보이지 않는다. Terminal 창의 Options에서 원래 크기로 되돌리면 된다.
- 실제 서버가 아니라 고정 데이터를 주는 가짜 서버와 Chrome으로 확인했다. Safari와 Firefox에서는 확인하지 않았다.
