# #393 채용공고 목록 맨 위에 원문 안내 한 줄 추가

- 이슈: #393 · 담당: 지웅 · 작성일: 2027-01-02

## 한 줄 요약

채용공고 파일을 열면 목록 맨 위에 "회사 이름을 누르면 새 탭이 열리고, 일부 공고는 영어"라는 안내가 보인다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | 공고 목록 맨 위에 안내 한 줄 (`JobPostingView.tsx`) |
| 모양 | `.notice` — 마크다운 미리보기의 인용문(blockquote)과 같은 모양 (`JobPostingView.module.css`) |

## 흐름

```
사용자: 채용공고 파일을 연다
 → useJobPostingFile: 공고를 받는다
 → JobPostingView: 필터를 적용해 보이는 지역(visibleRegions)을 구한다
      1개 이상: 안내 + 공고 목록
      0개:      안내 없이 "불러오는 중…", 오류 문장, "조건에 맞는 공고가 없습니다." 중 하나
```

## 핵심 컴포넌트·함수

### `JobPostingView`

- 하는 일: 보이는 공고가 있을 때만 안내를 그린다
- 왜: 불러오는 중이거나 오류이거나 결과가 없으면 `visibleRegions`가 모두 비어 있다. 그래서 이 조건 하나로 충분하다

```tsx
{visibleRegions.length > 0 && (
  <blockquote className={styles.notice}>…</blockquote>
)}
```

## 한계·다음 이슈

- 공고마다 영어인지 구분해 표시하지 않는다.
