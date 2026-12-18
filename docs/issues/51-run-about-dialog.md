# #51 Run 메뉴의 서비스 소개·후원 창이 없다

- 이슈: #51 · 담당: 영서 · 작성일: 2026-12-07

## 한 줄 요약

메뉴 Run → Start Debugging / Run Without Debugging을 누르면 서비스 소개·후원 창이 뜬다 (와이어프레임 P-16b).

## 한 일

| 종류 | 내용 |
| --- | --- |
| 새 컴포넌트 | `Dialog` — VSCode 확인 창 모양 공용 창 (아이콘·제목·내용·버튼). 회원 탈퇴 확인 창(#79)도 쓴다 |
| 새 컴포넌트 | `ServiceIntroDialog` — 서비스 소개 문구와 후원하기·닫기 버튼 |
| 바뀐 것 | `appMenus.ts` — Run 메뉴 두 항목에 `onRun` 연결 |
| 바뀐 것 | `Workbench` — 창이 열렸는지(`isServiceIntroOpen`) 기억 |

## 흐름

```
☰(또는 Windows 메뉴바) → Run → Start Debugging
 → appMenus의 onRun → Workbench: setIsServiceIntroOpen(true)
 → ServiceIntroDialog → Dialog 표시 (첫 버튼 '후원하기'에 포커스)
 → 닫기 / 후원하기 / Esc / 창 바깥 어두운 곳 클릭 → 닫힘
```

## 다른 사람이 쓰는 법

```tsx
<Dialog
  icon="warning"
  title="정말 탈퇴할까요?"
  buttons={[{ label: '탈퇴', isPrimary: true, onClick: withdraw }, { label: '취소', onClick: close }]}
  onClose={close}
>
  <p>되돌릴 수 없습니다.</p>
</Dialog>
```

## 한계·다음 이슈

- 후원 받을 곳(링크)이 정해지지 않아 **후원하기도 지금은 창만 닫는다.**
- F5 같은 키보드 단축키로는 열리지 않는다 (메뉴로만).
