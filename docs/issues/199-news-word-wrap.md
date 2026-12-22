# #199 뉴스 파일에서 긴 요약 줄을 접어서 보여 주기

- 이슈: #199 · 담당: 태민 · 작성일: 2026-12-22

## 한 줄 요약

뉴스 카테고리 파일과 구독한 키워드 기사 파일에서도 긴 줄을 에디터 폭에 맞춰 접어서 보여 준다. #168(기술 블로그 회사 파일)과 같은 `wordWrap` prop을 쓴다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 바뀐 것 | `EditorArea`: 접어서 보일 파일인지 `isWrappedFile` 하나로 묶고 `NewsEditor`의 `wordWrap`에 넘긴다 |
| 화면 | 카테고리 파일(`ai.tsx` 등)과 `subscription/subscribed` 파일의 긴 `content` 줄이 여러 줄로 접히고, 줄 번호는 하나로 남는다 |

## 흐름

```
파일 탭을 연다
 → EditorArea: 경로로 어떤 파일인지 알아낸다 (newsCategory, isSubscribedNewsFile, techBlogCompany)
 → isWrappedFile = 셋 중 하나면 true
 → NewsEditor wordWrap={isWrappedFile}
 → Monaco wordWrap: 'on' (화면에서만 접음) / 'off' (지금처럼 한 줄)
```

## 핵심 컴포넌트·함수

### `EditorArea`의 `isWrappedFile`

- 하는 일: 긴 줄을 접어서 보여 줄 파일인지 정한다. 뉴스 카테고리 파일, 구독한 키워드 기사 파일, 기술 블로그 회사 파일이다.
- 왜: 이미 있던 판단 값(`newsCategory`, `isSubscribedNewsFile`, `techBlogCompany`)을 그대로 쓰고, 조건이 길어져 이름 있는 값 하나로 묶었다. 기술 블로그 회사 파일은 #168 때처럼 계속 켜져 있다.

```tsx
const isWrappedFile =
  newsCategory !== undefined ||
  isSubscribedNewsFile ||
  techBlogCompany !== undefined
```

## 헷갈리기 쉬운 것

- **파일 내용에 줄바꿈을 넣지 않고 화면에서만 접는 이유** (#168과 같음): Command Palette, Search, 터미널 grep은 한 줄 단위로 찾는다. 요약 중간에 줄바꿈을 넣으면 한 기사의 요약이 여러 줄로 나뉘어 검색 결과와 줄 번호가 달라진다. Monaco `wordWrap: 'on'`은 보이는 모양만 바꾸고 줄 번호는 하나로 남긴다.
- **키워드 파일은 켜지 않는다**: 키워드 줄은 짧아서 접을 일이 없다. 또 줄 번호 옆 점(브레이크포인트, #177)으로 구독하는 파일이라, 줄 하나가 화면 한 줄로 보이게 지금 그대로 둔다.
- 접히는 위치는 에디터 폭에 따라 바뀐다. 폭이 좁으면 `title`, `link`, 맨 위 주석 줄도 함께 접힌다.
- 위장 코드(Z를 누르기 전)에도 `wordWrap`이 켜져 있지만, 위장 코드 줄은 짧아서 지금 폭에서는 접히지 않는다.

## 한계·다음 이슈

- 테크 피드의 구독한 글 파일(`techfeed/subscribe/subscribed`)은 다른 담당자 파일이라 켜지 않았다. 화면에서 직접 열어 보지는 않았다 (코드에서 `isWrappedFile`에 들어 있지 않음을 확인).
