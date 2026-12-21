# #177 키워드 파일과 브레이크포인트로 구독, 해제 (KEYWORD-04)

- 이슈: #177 · 담당: 태민 · 작성일: 2026-12-21

## 한 줄 요약

뉴스 폴더의 `subscription/keywords` 파일에 구독할 수 있는 키워드가 카테고리별 배열로 보인다. 키워드 줄 번호 옆을 누르면 구독하면서 빨간 점(브레이크포인트)이 찍히고, 다시 누르면 해제된다. 구독이 바뀌면 구독한 키워드 기사 파일(#173)이 첫 페이지부터 다시 불린다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | 탐색기 `subscription` 폴더에 `keywords` 파일 (테마마다 이름과 확장자가 다르다: `keywords.tsx`, `keywords.vue`, `Keywords.java`, `keywords.py`) |
| 화면 | 오른쪽 아래 알림 창. 10개를 넘기거나 서버에 닿지 못하면 이유를 5초 동안 보여 주고, X로 닫을 수 있다 |
| 화면 | 계정 메뉴 Subscribed Keywords를 누르면 키워드 파일이 열린다 |
| 새 함수 | `toKeywordFile` — 파일 글과 "줄 번호 → keywordId" 목록을 함께 만든다 |
| 새 훅 | `useKeywordFile` — 키워드 목록, 내 구독 id, 구독과 해제 토글 |
| 새 훅, 컴포넌트 | `useNotification`, `NotificationToast` — 오른쪽 아래 알림 |
| api | `GET /api/public/keywords`, `GET /api/subscriptions`, `POST /api/subscriptions`, `DELETE /api/subscriptions/{keywordId}` |
| 바뀐 것 | `NewsEditor` — `breakpoints` prop을 받으면 줄 번호 왼쪽 점 자리(glyph margin)를 열고 점을 그린다 |
| 바뀐 것 | `newsCodeStyles` — 문자열 배열 모양(`toStringArrayLines`), 파일 앞뒤 줄(`fileStartLines`, `fileEndLines`) |
| 바뀐 것 | `useSubscribedNews` — `reload()` 추가 |
| 바뀐 것 | `workspaceLayout.keywordFilePath`, 탐색기, 터미널 `cat`, `ActivityBar`, `Workbench` |

## 흐름

```
처음 열 때
 → useKeywordFile: GET /api/public/keywords (로그인과 상관없이)
 → 로그인 상태면 GET /api/subscriptions → 구독한 keywordId 모음
 → EditorArea: toKeywordFile(글, keywordLines) → 구독한 줄만 NewsEditor에 점으로 넘김

사용자: 키워드 줄 번호 옆 점 자리 클릭
 → NewsEditor: onMouseDown, 대상이 GUTTER_GLYPH_MARGIN이고 키워드 줄이면 onToggle(줄 번호)
 → EditorArea: 줄 번호 → keywordId
 → useKeywordFile.toggleSubscription
     비로그인     → 로그인 선택창만 연다 (점 없음, 요청 없음)
     요청 중      → 무시 (빠르게 두 번 눌러도 요청 하나)
     구독한 키워드 → DELETE /api/subscriptions/{keywordId} (204)
     아니면       → POST /api/subscriptions { word } (201, 이미 구독이면 200)
 → 성공: 점을 찍거나 지우고, useSubscribedNews.reload()로 구독한 키워드 기사 파일을 첫 페이지부터 다시 불러옴
 → 실패: 점은 그대로, 오른쪽 아래 알림
     409 SUBSCRIPTION_LIMIT_EXCEEDED_EXCEPTION "구독은 10개까지 할 수 있습니다."
     404 KEYWORD_NOT_FOUND_EXCEPTION "구독할 수 있는 키워드가 아닙니다."
     연결 실패 "서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요."
```

## 핵심 컴포넌트·함수

### `toKeywordFile(groups, categories, style)`

- 하는 일: 테마 언어 모양으로 키워드 배열 글을 쓰면서, 키워드가 들어간 줄 번호와 keywordId를 같이 모은다.
- 왜: 테마마다 줄 모양이 다르다. Vue는 맨 앞에 `<script setup>` 한 줄이 붙고, Java는 `List.of(`로 연다. 글과 줄 번호를 따로 계산하면 한쪽만 바뀌었을 때 점이 다른 키워드에 찍힌다. 글을 쓴 그 자리에서 번호를 세면 어긋날 수 없다.

```ts
const lineNumberOffset = style.fileStartLines.length + 1
group.keywords.forEach((keyword, index) => {
  keywordLines.push({
    lineNumber: lineNumberOffset + lines.length + index + 1,
    keywordId: keyword.keywordId,
  })
})
```

### `useKeywordFile().toggleSubscription(keywordId)`

- 하는 일: 비로그인이면 로그인 선택창, 구독이면 해제, 아니면 구독. 서버가 성공이라고 답한 뒤에만 점을 바꾼다.
- 왜: 설계 결정 댓글의 1, 2번. 먼저 찍고 실패하면 지우는 방식은 11번째에서 점이 깜빡인다.

```ts
if (isSubscribed) {
  await deleteSubscription(keywordId)
} else {
  await createSubscription(keyword.word)
}
setSubscribedKeywordIds((previous) =>
  isSubscribed ? toIdsWithout(previous, keywordId) : toIdsWith(previous, keywordId),
)
```

### `NewsEditor`의 `breakpoints` prop

- 하는 일: `{ lines, targetLines, onToggle }`을 받으면 glyph margin을 열고, `lines`에 빨간 원, 마우스를 올린 `targetLines` 줄에 흐린 원을 그린다. 점 자리를 누르면 `onToggle(줄 번호)`.
- 왜: Monaco는 `NewsEditor` 안에서만 다룬다(CLAUDE.md). 에디터는 구독을 모르고 "어느 줄에 점, 어느 줄을 누를 수 있나"만 안다. 다른 파일은 prop이 없어서 지금처럼 glyph margin이 없다.

## 다른 사람이 쓰는 법

- 다른 파일에서 줄 옆 점을 쓰려면 `NewsEditor`에 `breakpoints`만 넘기면 된다. 넘기지 않으면 아무것도 바뀌지 않는다.
- `newsCodeStyles`에 문자열 배열 모양 `toStringArrayLines(변수 이름, 값 목록)`이 생겼다. `values[i]`는 돌려준 배열의 `[i + 1]` 칸에 있다. 이 배치를 바꾸면 키워드 파일 점 위치가 틀어진다.
- 파일을 감싸는 줄은 `fileStartLines`, `fileEndLines`에 적는다. `wrapFile`은 이 둘로 만들어지므로 따로 고치지 않는다.
- 오른쪽 아래 알림이 필요하면 `Workbench`의 `notification.show(문장)`을 쓴다. 한 번에 하나만 보이고 5초 뒤 사라진다.

## 헷갈리기 쉬운 것

- **점은 서버 성공 뒤에만 찍는다**: 먼저 찍으면 빠르지만, 11번째나 서버 오류에서 찍었다 지우는 깜빡임이 생긴다.
- **10개 제한은 화면에서 세지 않는다**: 다른 탭이나 기기에서 한 구독까지 같은 기준으로 세는 곳은 서버뿐이다. 화면은 409를 받아 서버 메시지를 그대로 알림에 띄운다.
- **Monaco는 NewsEditor에, 구독은 밖에**: 에디터가 구독을 알면 다른 파일에서도 구독 코드가 따라 들어온다. 줄 번호와 콜백만 주고받아서 에디터는 키워드 파일이 아니어도 쓸 수 있다.
- **줄 번호와 keywordId를 한 함수에서 만든다**: 위 `toKeywordFile` 참고. Vue 파일은 맨 앞 `<script setup>` 때문에 모든 번호가 1씩 밀린다.
- **glyph margin**: 줄 번호 왼쪽의 점 자리. Monaco 기본값이 꺼져 있어 `glyphMargin: breakpoints !== undefined`로 키워드 파일에서만 연다.
- **로그아웃 중에 온 응답**: 요청을 기다리는 사이 로그아웃하면 응답이 와도 점을 찍지 않는다. 함수가 만들어질 때의 `isSignedIn`은 기다리는 동안 바뀌지 않아서 `isSignedInRef`로 최신 값을 본다.

## 한계·다음 이슈

- 키워드 파일 검색과 Command Palette 연결은 이번 범위에서 뺐다.
- 터미널 `cat`은 키워드 목록만 보여 주고 구독 표시는 없다.
- 구독을 바꾼 직후 `reload()`와 스크롤로 부른 `loadMore()`가 겹치면 구독한 키워드 기사 파일에 같은 기사가 두 번 붙을 수 있다. 로컬에서는 재현하지 않았다.
- 노션에서 teum API 명세 페이지를 찾지 못해 응답 모양은 BE dev 코드(`KeywordFileResponse`, `MySubscriptionsResponse`, `SubscriptionController`)를 기준으로 했다.
