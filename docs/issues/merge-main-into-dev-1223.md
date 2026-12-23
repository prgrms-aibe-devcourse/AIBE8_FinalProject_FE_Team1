# main을 dev에 합치기 (#234 squash 정리)

- 이슈: 없음 (배포 정리) · 담당: Luvys99 · 작성일: 2026-12-23

## 한 줄 요약

배포 PR #234를 squash로 병합해서 생긴 dev와 main의 기록 차이를 맞췄다. 코드는 바뀌지 않았다.

## 헷갈리기 쉬운 것

- squash는 여러 커밋을 새 커밋 하나로 만든다. main에 생긴 그 커밋이 dev에는 없어서, 내용이 같아도 다음 배포 PR에서 충돌이 난다
- 그래서 **dev → main 배포 PR과 이 PR은 "Create a merge commit"으로** 병합한다. dev로 가는 기능 PR은 그대로 squash다
