# #390 신고 처리를 커뮤니티에서 관리자 전용 탭으로 옮기기

- 이슈: #390 · 담당: 영서 · 작성일: 2026-12-31

## 한 줄 요약

관리자가 계정 메뉴의 Reports로 신고 처리 탭을 열어 글·댓글·채팅 신고를 한곳에서 처리한다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | 계정 메뉴에 Reports 추가 (관리자에게만 보임). 커뮤니티의 Reports 버튼은 없앰 |
| 새 컴포넌트 | `ReportView` — 신고 처리 탭. 주소 줄과 `ReportList`를 그림 |
| 바뀐 것 | `useWorkbench` — `isAdmin`, `openReports`, `handledReportCount` 추가 |

## 흐름

```
관리자: 계정 메뉴 → Reports
 → useWorkbench: openReports() → 'web://reports' 탭
 → ReportView → ReportList: GET /api/admin/reports
관리자: 승인 또는 기각
 → PATCH /api/admin/reports/{reportId}
 → countHandledReport() → 열려 있는 커뮤니티가 글 목록을 다시 받음
```

## 핵심 컴포넌트·함수

### `ReportView`

- 하는 일: 신고 목록을 탭 하나로 보여 준다
- 왜: 채팅 신고도 커뮤니티 안에서 처리하고 있어 찾기 어려웠다. 처리 방법이 같아서 목록은 나누지 않았다

## 헷갈리기 쉬운 것

- 메뉴를 숨기는 것은 화면을 깔끔하게 하려는 것이다. 권한은 서버가 `/api/admin/**`에서 막는다
- 내 글과 공지는 신고할 수 없어 Report 버튼이 보이지 않는다

## 한계·다음 이슈

- 신고 종류별로 골라 볼 수 없다. 서버에 종류 조건이 있어야 한다
