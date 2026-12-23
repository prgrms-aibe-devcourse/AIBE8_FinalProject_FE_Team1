# #222 키워드별 블록과 hover 창 부품을 뉴스와 같이 쓰게 정리 (테크 피드 동작 그대로)

- 이슈: #222 · 담당: 태민 · 작성일: 2026-12-23

## 한 줄 요약

테크 피드 구독한 글 파일(#185)의 키워드 블록 쓰기, 글 불러오기 훅, hover 창이 글 타입을 모르고도 동작하게 바꿨다. 테크 피드 화면과 동작은 그대로다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 새 함수 | `shared/keywordBlocksFile.ts` `toKeywordBlocksFile(blocks, style, options)` — 키워드마다 배열 블록을 쓰고 마우스 자리(변수 이름, "더 보기" 줄)를 같이 센다 |
| 옮김 | `useKeywordArticles` — `domains/techfeed/` → `shared/`. 불러오는 함수(`loadPage`)를 인자로 받는다 |
| 바뀐 것 | `KeywordArticlesPopover` — `loadPage`, `toFields`, `typeName`을 props로 받는다. 테크 피드 타입과 api를 직접 쓰지 않는다 |
| 바뀐 것 | `toTechFeedSubscribedFile` — `toKeywordBlocksFile`을 부르기만 한다. 주석 문구와 글 필드만 넘긴다 |
| 새 함수 | `toKeywordPopoverFields` — 창 안 글 필드 (지금 창 순서 그대로) |
| 바뀐 것 | `EditorArea` — 창에 테크 피드 api, 필드 함수, `Article`을 넘긴다. 창을 여닫는 조건은 그대로 |
| 바뀐 것 | `NewsEditor` — `hotspots` 주석 문구만 |

## 흐름

```
테크 피드 구독한 글 파일을 Alt+X로 연다
 → EditorArea: toTechFeedSubscribedFile(블록, 언어 모양)
     → toKeywordBlocksFile: 블록 글 + 마우스 자리 (테크 피드 문구, toSubscribedArticleFields)
 → NewsEditor hotspots: 자리에 마우스 1초 또는 클릭 → useKeywordPopover가 창을 연다
 → KeywordArticlesPopover(loadPage=getTechFeedKeywordArticles, toFields=toKeywordPopoverFields, typeName='Article')
     → useKeywordArticles(keywordId, loadPage): 첫 20개, 끝까지 스크롤하면 다음 20개
```

## 핵심 컴포넌트·함수

### `toKeywordBlocksFile(blocks, style, options)`

- 하는 일: 블록 쓰기와 자리 세기. 블록 타입은 제네릭이고, 주석 문구와 필드 변환은 `options`로 받는다.
- 왜: 자리 세기는 테마(TS, Java, Python, Vue)마다 줄 모양이 달라 틀리기 쉽다. 뉴스 구독한 기사 파일이 같은 함수를 써서 한 벌로 둔다.

```ts
toKeywordBlocksFile(blocks, style, {
  emptyComments, headerComments, emptyBlockComment,
  toMoreText: (block) => ..., // undefined면 "더 보기" 줄을 넣지 않는다
  toFields: toSubscribedArticleFields,
})
```

### `KeywordArticlesPopover`

- 하는 일: 창 안 글을 `toFields`가 돌려준 순서대로 `{ 필드: "값", }` 모양으로 그린다. 필드 이름이 `link`, `discussion`이면 값을 새 탭 링크로 그린다.
- 왜: 창이 글 타입을 몰라야 뉴스 기사도 같은 창으로 보여 줄 수 있다.

## 헷갈리기 쉬운 것

- **props와 인자로 뺀 값**: 창의 `loadPage`(글 20개 받기), `toFields`(글 → 필드 목록), `typeName`(제목 줄 타입 이름). 훅의 `loadPage`. 블록 함수의 주석 문구 4가지와 `toFields`.
- **테크 피드가 넘기는 값이 지금과 같은 이유**
  - `loadPage`는 전에 훅 안에서 부르던 `getTechFeedKeywordArticles` 그대로다. api 파일의 함수라 그릴 때마다 바뀌지 않아서, 훅의 useEffect도 전처럼 키워드가 바뀔 때만 돈다.
  - `toKeywordPopoverFields`는 전에 창이 직접 그리던 순서(title, link, discussion?, content?, source, date)를 그대로 만든다. 파일의 필드 순서(`toSubscribedArticleFields`)와 다르다.
  - 마지막 필드에만 쉼표가 없는 규칙은 "목록의 마지막"으로 바꿨다. 전에도 마지막은 늘 `date`였다.
  - 블록 함수의 `toMoreText`는 글이 있으면 늘 문구를 돌려준다(남은 글이 없으면 "전체 보기"). 그래서 "더 보기" 줄이 전처럼 늘 생긴다.
- **제네릭**(`<Article>`): 함수나 컴포넌트를 쓸 때 타입을 정하는 문법이다. `KeywordBlock<TechFeedSubscribedArticle>`처럼 글 타입을 끼워 넣는다.

## 한계·다음 이슈

- 테크 피드 샘플에서 글이 가장 많은 키워드는 14개라 창의 "다음 20개" 받기는 화면에서 확인하지 못했다. 훅 안의 받기 로직은 불러오는 함수만 바꾸고 그대로다. 다음 이슈(뉴스 구독한 기사 파일)에서 실제 데이터로 확인한다.
- 다음 이슈: 뉴스 구독한 기사 파일을 키워드별 블록과 hover 창으로 (KEYWORD-05)
