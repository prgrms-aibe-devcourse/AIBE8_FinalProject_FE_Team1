# #185 테크 피드 구독한 글을 키워드 블록으로 나누고 hover 창으로 전체 글 보기

- 이슈: #185 · 담당: 지웅 · 작성일: 2026-12-21

## 한 줄 요약

`techfeed/subscribe/subscribed` 파일이 구독한 키워드마다 블록 하나(최신 5개)로 나뉜다. Z를 누른 채 변수 이름(`LLM`)이나 "더 보기" 줄에 마우스를 1초 올리거나 누르면 VSCode hover 모양의 창이 떠서 그 키워드의 글 전체를 보여 주고, Z를 떼면 바로 닫힌다. #181 위에서 작업했고 지금은 샘플 데이터로 동작한다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | 구독한 글 파일: `const LLM = [ ...최신 5개, // ▸ LLM 글 N개 더 보기 ]` 블록이 키워드마다 |
| 새 컴포넌트 | `KeywordArticlesPopover` — 한 키워드의 글 전체를 객체 모양으로 보여 주는 창 (링크는 새 탭) |
| 새 훅 | `useKeywordPopover` — 창을 열고 닫는 시점 (1초 뒤 열기, 누르면 바로, 0.15초 뒤 닫기, Esc) |
| 새 훅 | `useKeywordArticles` — 창이 열리면 첫 20개, 끝까지 스크롤하면 다음 20개 |
| 바뀐 것 | `NewsEditor` — 선택 prop `hotspots`: 글자 자리에 마우스가 들어오고 나가고 눌린 것을 알린다. 넘기면 Monaco 기본 hover는 끈다 |
| 바뀐 것 | `toTechFeedSubscribedFile` — 블록 글과 "마우스를 올릴 자리"(변수 이름, "더 보기" 줄)를 함께 만든다 |
| api | `getTechFeedSubscribedBlocks`, `getTechFeedKeywordArticles` — 지금은 샘플이 답한다 |

## 흐름

```
사용자: subscribed 파일에서 Z (Hold는 누르고 있는 동안, Toggle은 켠 동안)
 → EditorArea: 위장 코드 대신 키워드 블록 글 + NewsEditor에 hotspots(변수 이름, "더 보기" 줄)

사용자: 변수 이름에 마우스
 → NewsEditor onMouseMove: 자리에 들어옴 → hotspots.onEnter → useKeywordPopover.hoverStart (1초 타이머)
 → 1초 뒤 창 (누르면 onClick → 바로)
 → KeywordArticlesPopover → useKeywordArticles: 첫 20개, 스크롤 끝에서 다음 20개

닫기
 → 자리·창 밖으로 나감 → 0.15초 뒤 (그 사이 창 안으로 들어오면 취소)
 → Esc
 → Z를 떼거나 끔 → EditorArea useEffect가 창과 열기 타이머를 지움 (다시 Z를 눌러도 다시 뜨지 않음)
```

## 핵심 컴포넌트·함수

### `NewsEditor`의 `hotspots` prop

- 하는 일: `{ spots, onEnter, onLeave, onClick }`을 받아 글자 자리에 밑줄 모양을 입히고, 마우스가 자리에 들어오거나 나가거나 누르면 알린다.
- 왜: Monaco는 `NewsEditor` 안에서만 다룬다(CLAUDE.md). #177 `breakpoints`처럼 에디터는 "어느 자리"만 알고 무엇을 띄우는지는 모른다. Monaco 기본 hover(TS 타입 설명)는 이 창과 겹쳐서 이 prop이 있을 때만 끈다.

### `toTechFeedSubscribedFile(blocks, style)`

- 하는 일: 키워드마다 `style.toArrayLines`로 배열을 쓰고, 닫는 줄 앞에 "더 보기" 주석을 같은 들여쓰기로 넣으면서 변수 이름과 주석의 줄 번호·글자 범위를 같이 센다.
- 왜: 글을 쓴 자리에서 위치를 세야 테마(TS, Java, Python, Vue)마다 줄 모양이 달라도 마우스 자리가 어긋나지 않는다.

### Z를 떼면 닫기 (`EditorArea`)

- 하는 일: `isShowingNews`가 false가 되면 `useKeywordPopover().close()`로 창과 열기 타이머를 지운다.
- 왜: 숨기기만 하면 Z를 다시 눌렀을 때 그 창이 그대로 다시 뜬다. `close`는 `useCallback`이라 effect가 Z 상태가 바뀔 때만 돈다.

```ts
useEffect(() => {
  if (!isShowingNews) {
    closeKeywordPopover()
  }
}, [isShowingNews, path, closeKeywordPopover])
```

## 헷갈리기 쉬운 것

- **창 모양은 VSCode hover와 같게**: 선언 줄과 글 목록이 같은 배경, 가는 회색 테두리, VSCode 스크롤바(얇은 반투명 회색 막대, `::-webkit-scrollbar`), 에디터 글꼴. 창은 마우스 위치가 아니라 단어 바로 아래, 단어 시작에 맞춰 뜬다 (`NewsEditor`가 넘기는 `HotspotAnchor`). 아래 공간이 모자라면 단어 위에 뜬다.
- **닫기 전에 "마우스가 창 위에 있는지" 다시 확인한다** (`isOverPopoverRef`): 클릭으로 연 뒤에는 Monaco의 "에디터에서 나감" 알림이 "창에 들어옴"보다 늦게 올 수 있다. 순서만 믿으면 마우스가 창 안에 있는데도 0.15초 뒤 닫혀서, 닫기 예약이 실행되는 순간 이 값을 본다.

- **Hold와 Toggle을 따로 다루지 않는다**: 창은 "글이 보이는 동안(`isShowingNews`)"에만 뜨므로 두 모드에서 같은 규칙으로 움직인다.
- **Z를 누르기 전에 이미 변수 이름 위에 있던 마우스**는 한 번 움직여야 열린다. 자리는 글이 보일 때 생기기 때문이다.
- **블록은 5개, 창은 20개씩**: 블록은 파일을 짧게 두려고 5개, 창은 실제 글이 많을 수 있어 스크롤할 때 20개씩 받는다.
- **개발 중 자동 새로고침(HMR)**: 훅 구성이 바뀌면 화면이 하얗게 될 수 있다. 새로고침하면 된다 (코드 문제가 아님).

## 한계·다음 이슈

- 백엔드에 키워드별 블록 API와 키워드별 글 API가 없다. 지금 구독 글 API(`GET /api/tech-feeds/subscriptions/articles`)는 HN 글만 키워드 구분 없이 준다. GeekNews 글도 넣고 키워드별로 나눠 주도록 바꾼 뒤 `api/techFeed.ts`의 두 함수 안만 바꿔 연결한다.
- 창 안 코드 색은 Dark+ 색으로 고정이다. 밝은 테마에서는 대비가 낮을 수 있다.

## 확인 결과

- `lint` · `typecheck` · `format:check` · `build`가 통과했다.
- TS · Java · Python · Vue 모양 모두에서 마우스 자리가 변수 이름과 "더 보기" 줄에 정확히 맞았다 (스크립트로 확인).
- 로컬 화면(React 테마, Toggle 모드)에서 Z를 켜고 `LLM`에 마우스를 올리니 1초 뒤 `const LLM: Article[] (6)` 창이 떴고, 마우스를 빼니 닫혔다.
- 변수 이름을 누르면 바로 열렸고, 누른 뒤 마우스를 창 안으로 옮겨도 닫히지 않았다 (MutationObserver로 창이 남아 있는 것 확인).
- 창 안을 스크롤하면 창만 스크롤되고 뒤 에디터는 움직이지 않았다. 스크롤바는 VSCode처럼 얇은 회색 막대로 보였다.
- 창이 떠 있는 채로 Z를 끄니 위장 코드로 바뀌면서 창이 사라졌고, Z를 다시 켜도 창은 다시 뜨지 않았다.
- Hold 모드는 키를 누른 채 확인할 수 없어 Toggle 모드로 확인했다. 두 모드 모두 같은 `isShowingNews`로 판단한다.
