# #304 community를 누르면 글 목록으로 돌아가기

- 이슈: #304 · 담당: Luvys99 · 작성일: 2026-12-29

## 한 줄 요약

글을 보다가 Containers의 `community`를 누르면 글 목록이 보인다.

## 흐름

```
사용자: Containers의 community 클릭
 → Workbench.openCommunityList: 게시판 탭을 열고 listRequestCount를 1 늘린다
 → CommunityView: 값이 달라졌으면
     글이나 신고 목록을 보는 중 → 글 목록
     쓰거나 고치는 중 → 그대로 (쓰던 내용을 지키려고)
```

## 헷갈리기 쉬운 것

- 왼쪽 Containers 아이콘은 게시판 탭만 열고, 보던 글은 그대로 둔다.
- 글 목록으로 돌아갈 때 목록을 다시 받지는 않는다. 새 글은 새로고침 버튼으로 받는다.
