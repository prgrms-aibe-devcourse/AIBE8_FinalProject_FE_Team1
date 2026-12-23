# #219 테크 피드 subscribe 폴더 이름을 subscription으로 바꾸기

- 이슈: #219 · 담당: 지웅 · 작성일: 2026-12-23

## 한 줄 요약

탐색기 `techfeed/subscribe` 폴더 이름을 `techfeed/subscription`으로 바꿔 뉴스 구독 폴더(`news/subscription`, #177)와 이름을 맞췄다. 동작은 바뀌지 않는다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 바뀐 것 | 폴더 구조 테마 6개의 `techFeedKeywordsFilePath`, `techFeedSubscribedFilePath` — `techfeed/subscribe/` → `techfeed/subscription/` |
| 바뀐 것 | 주석, `domains/techfeed/README.md`, 구독한 글 파일의 안내 문구 "subscription 폴더의 키워드 파일에서…" |

## 핵심 결정

### 뉴스 구독 폴더와 같은 이름

두 폴더 모두 `keywords` 파일(브레이크포인트로 구독)과 `subscribed` 파일(구독한 글)을 담는다. 같은 기능이 같은 이름으로 보이게 했다. 폴더 이름이라 동사(subscribe)보다 명사(subscription)가 자연스럽다.

## 헷갈리기 쉬운 것

- 경로는 테마 파일(`folderThemes/*.ts`)에만 적혀 있고, 탐색기·탭·에디터·터미널은 모두 그 경로를 따른다. 다른 코드는 바꿀 필요가 없다.
- 열린 탭은 브라우저에 저장되지 않아서, 예전 경로(`subscribe/`)의 탭이 남지 않는다.
- 지난 이슈 정리(#181, #185)는 그때의 기록이라 `subscribe`로 그대로 둔다.

## 확인 결과

- `lint` · `typecheck` · `format:check` · `build`가 통과했다.
- 로컬 화면(React 테마) 탐색기에서 `techfeed > subscription > keywords.tsx, subscribed.tsx`로 보였다.
