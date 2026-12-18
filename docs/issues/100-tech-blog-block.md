# #100 refactor: 기술 블로그 글 블록 함수 분리

- 이슈: #100 · 담당: 영서 · 작성일: 2026-12-08

## 한 줄 요약

기술 블로그가 뉴스 도메인의 함수를 가져다 쓰던 것을 끊고, 같은 일을 하는 함수를 기술 블로그 폴더 안에 따로 두었다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 새 훅·함수 | `toTechBlogArticleBlock` (`domains/blog/techBlogFile.ts`) — 글 하나를 `{ title, content, link, source, date }` 블록으로 바꾼다 |
| 바뀐 것 | `domains/news/toNewsFileContent.ts`의 `toArticleBlock`은 뉴스 안에서만 쓰므로 export를 뺐다 |
| 화면 | 바뀌지 않음 (두 함수가 만드는 글자가 같다) |

## 헷갈리기 쉬운 것

- 팀 규칙 「도메인끼리는 서로 import하지 않는다」 때문에, 모양이 같은 함수라도 도메인마다 따로 둔다. 뉴스 파일 모양을 바꿨을 때 기술 블로그가 같이 바뀌지 않게 하려는 것이다.
