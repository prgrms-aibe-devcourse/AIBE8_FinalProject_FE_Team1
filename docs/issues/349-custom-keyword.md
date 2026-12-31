# #349 키워드 파일에 직접 쓴 단어로 구독

- 이슈: #349, 담당: 태민, 작성일: 2026-12-31

## 한 줄 요약

뉴스와 테크 피드의 키워드 파일에 목록에 없는 단어를 직접 쓰고, 줄 번호 옆을 눌러 구독할 수 있다. VS Code와 IntelliJ 화면이 똑같이 동작한다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | 키워드 파일에 글을 쓸 수 있다. 쓸 수 없는 단어는 그 줄에 빨간 밑줄과 이유가 보인다. 구독한 단어는 다시 열었을 때 파일 맨 아래 "내가 추가한 단어" 묶음에 보인다. 줄을 지우고 파일을 떠나면 그 구독을 해제한다 |
| 새 함수 | `shared/keywordLines.ts`: 줄에서 단어를 읽는 `readKeywordWord`, 점 찍을 줄을 정하는 `toSubscribedLineNumbers`, 맨 아래에 덧붙일 글을 만드는 `toMissingCustomWordsText`, 떠날 때 해제할 구독을 정하는 `toDeletedSubscriptions` |
| 새 훅 | `shared/useKeywordSubscription`: 키워드 파일 하나의 목록, 구독, 고친 글을 맡는다. 뉴스와 테크 피드가 각자 한 번씩 부른다 |
| api | 구독 요청(`POST /api/subscriptions`, `POST /api/tech-feeds/subscriptions`)의 주소와 모양은 그대로다. 응답의 대표 단어와 내 구독 목록의 `userAdded`를 쓴다 |
| 바뀐 것 | `NewsEditor`에 `lineErrors`(빨간 밑줄)와 `pendingAppend`(맨 아래에 덧붙이기)가 생겼다. `useKeywordFile`과 `useTechFeedSubscription`의 겹치던 구독 코드는 새 훅으로 옮겼다 |

## 흐름

```
사용자: 키워드 파일 아무 줄에 스레드를 쓴다
 → NewsEditor → useFileEditor → changeText: 고친 글을 메모리에 기억한다
 → toKeywordLines: 글을 줄마다 읽어 단어와 줄 번호를 찾는다

사용자: 그 줄의 줄 번호 옆을 누른다        (비로그인이면 로그인 선택창. 쓰던 글은 남는다)
 → toggleSubscription('스레드')
 → POST /api/subscriptions { word }
    성공: 응답의 keywordId를 기억하고, 같은 id의 단어가 적힌 모든 줄에 점을 찍는다
    400: 그 줄에 빨간 밑줄과 서버 message. 단어를 고치면 사라진다
    그 밖의 실패(10개 제한 등): 오른쪽 아래 알림

로그인하거나 새로고침한다
 → GET /api/subscriptions
 → 글에 없는 userAdded 단어만 파일 맨 아래에 한 번 덧붙인다   (하나도 없으면 묶음도 없다)

키워드 파일을 떠난다        (다른 탭, 탭 닫기, 모드나 폴더 구조 테마 바꾸기)
 → useWorkbench가 보던 화면이 바뀐 것을 보고 leaveFile을 부른다
 → toDeletedSubscriptions: 글에 있던 구독 단어 중 줄이 모두 사라진 것을 찾는다
 → 보내던 요청이 끝난 뒤 DELETE /api/subscriptions/{keywordId}
    성공: 구독한 기사 파일을 다시 받고 "스레드 구독을 해제했습니다." 알림
    실패: 구독은 그대로. 다시 열면 점과 함께 보인다
 → 고친 글을 버린다. 다시 열면 지금 구독한 상태로 새로 만든 글이 보인다

로그아웃한다
 → 고친 글, 점, 단어를 모두 지우고 에디터가 파일을 새로 만든다
```

## 핵심 컴포넌트·함수

### `toSubscribedLineNumbers()`

- 하는 일: 점을 찍을 줄 번호를 정한다.
- 왜: 줄 번호를 기억하면 위에 줄을 넣었을 때 점이 다른 단어로 밀린다. 그래서 지금 글을 다시 읽고, 단어가 아니라 키워드 id로 비교한다. 별칭(Anthropic)과 대표 단어(앤트로픽)는 id가 같아서 두 줄에 모두 점이 찍힌다.

```ts
const keywordId = keywordIdByWord.get(word)
return keywordId !== undefined && subscribedKeywordIds.has(keywordId)
```

### `toDeletedSubscriptions()`

- 하는 일: 키워드 파일을 떠날 때 어떤 구독을 해제할지 정한다.
- 왜: "구독했는데 글에 없는 단어"를 모두 해제하면, 구독 목록이 늦게 왔을 때 사용자가 지우지 않은 단어까지 해제한다. 그래서 목록이 글에 들어간 때의 단어와 그 뒤에 점을 누른 단어(`trackedWords`)만 비교한다. 별칭 줄이나 같은 단어의 다른 줄이 남아 있으면 키워드 id가 같아서 해제하지 않는다.

```ts
subscribedKeywordIds.has(keywordId) && !writtenIds.has(keywordId)
```

### `leaveFile()` (`useKeywordSubscription.ts`)

- 하는 일: 떠난 파일의 고친 글을 버리고, 지운 단어의 해제 요청을 보낸다.
- 왜: 구독과 해제 요청은 앞 요청이 끝난 뒤에 보낸다(`lastRequestRef`). 방금 구독한 단어의 줄을 지우고 떠나도 해제가 빠지지 않는다. 해제하는 동안에는 `releasingKeywordIds`로 가려서, 답이 오기 전에 다시 열어도 지운 단어가 보이지 않는다.

### `appendToEnd()` (`NewsEditor.tsx`)

- 하는 일: 사용자가 고치고 있는 글의 맨 아래에만 글을 넣는다. 한글을 조합하는 중이면 조합이 끝난 뒤에 넣는다.
- 왜: `setValue`는 커서, 선택, 실행 취소 기록을 모두 지운다. `applyEdits`는 실행 취소 기록에 남지 않아 ⌘Z를 눌러도 사용자가 쓴 글만 되돌아간다.

```ts
model.applyEdits([{ range: monaco.Range.fromPositions(end), text }])
```

### `toKeywordModelPath()` (`editorModels.ts`)

- 하는 일: 고칠 수 있는 키워드 파일의 모델(Monaco가 기억하는 파일 내용) 경로에 버전을 붙인다. 버전은 파일을 떠나거나 로그아웃할 때 바뀐다.
- 왜: 경로가 달라지면 모델이 새로 생긴다. 글만 되돌리면 ⌘Z로 버린 글이나 앞 계정이 쓴 단어가 돌아온다.

## 다른 사람이 쓰는 법

- 다른 파일에서도 줄에 오류를 보여 주려면 `NewsEditor`에 `lineErrors={[{ lineNumber, message }]}`를 넘긴다.

## 헷갈리기 쉬운 것

- 기본 키워드 목록과 카테고리를 받기 전에는 키워드 파일이 읽기 전용이다. 늦게 온 목록이 쓰던 글을 덮어쓰지 않게 하려는 것이다.
- 점을 눌러 해제하면 줄은 그대로 있고, 떠났다 오면 사라진다. 점을 찍지 않고 쓰기만 한 단어와 빨간 밑줄도 떠났다 오면 사라진다.
- 줄을 지우는 순간에는 해제하지 않는다. 떠나기 전에 다시 쓰거나 ⌘Z로 되돌리면 구독이 그대로다. 줄을 주석으로 바꾸고 떠나면 지운 것으로 본다.
- 로그인 창, 설정 창, 알림이 뜨는 것은 떠난 것이 아니다. 로그인하지 않고 쓴 단어는 로그인한 뒤에도 남는다.
- 줄 끝 주석(`"구글", // 메모`)은 빼고 단어만 읽는다. 주석 기호 앞에 공백이나 쉼표가 있어야 주석이다. `구글, 애플`처럼 한 줄에 여러 단어를 쓰면 단어로 읽지 않는다.
- 터미널 `cat`에는 고치는 중인 글이 보이지 않는다. 구독한 단어만 묶음으로 보인다.
- Vue 테마에서 글을 고친 뒤 덧붙이면 묶음이 `</script>` 아래에 생긴다. 떠났다 오면 `</script>` 안에 보인다.

## 한계·다음 이슈

- 백엔드 #449와 #453이 모두 배포된 뒤에 머지해야 한다. 그 전에는 직접 쓴 단어를 서버가 받지 않는다.
- 로그인한 직후 내 구독 목록이 오기 전에 점을 누르면, 늦게 온 목록이 방금 찍은 점을 지울 수 있다. 전부터 있던 동작이고, 서버에는 구독돼 있어 새로고침하면 점이 보인다.
- 쓰던 글은 메모리에만 있어서 새로고침하면 구독하지 않은 단어는 사라진다. 새로고침은 떠난 것으로 보지 않아서, 줄을 지우고 바로 새로고침하면 구독이 그대로다.
