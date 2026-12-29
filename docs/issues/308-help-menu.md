# #308 Help 메뉴에 단축키 안내와 문의하기 연결

- 이슈: #308 · 담당: Luvys99 · 작성일: 2026-12-29

## 한 줄 요약

눌러도 반응이 없던 Help 메뉴의 단축키 안내와 문의하기가 창을 연다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 새 컴포넌트 | `ShortcutsDialog` — 지금 OS 모양으로 단축키 표를 보여 준다 |
| 새 컴포넌트 | `ContactDialog` — 문의 이메일과 주소 복사·메일 쓰기 버튼 |
| 바뀐 것 | 단축키 목록을 `welcomeGuide.ts`에서 `shortcuts.ts`로 옮겨 도움말과 같이 쓴다 |
| 바뀐 것 | 문의 이메일을 `CONTACT_EMAIL`로 빼서 약관·개인정보처리방침과 같이 쓴다 |
| 바뀐 것 | Codex 톱니바퀴 메뉴의 Keyboard shortcuts도 같은 창을 연다 |

## 흐름

```
사용자: Help → Keyboard Shortcuts Reference (또는 Codex 톱니바퀴 → Keyboard shortcuts)
 → Workbench의 isShortcutsOpen이 true → ShortcutsDialog

사용자: Help → 문의하기
 → Workbench의 isContactOpen이 true → ContactDialog
 → 주소 복사: 클립보드에 넣는다   (브라우저가 막으면 직접 복사하라고 알려 준다)
 → 메일 쓰기: mailto 주소로 이동해 메일 앱을 연다
```

## 다른 사람이 쓰는 법

- 단축키를 새로 만들면 `shortcuts.ts`의 `SHORTCUTS`에 한 줄 추가한다. 도움말과 안내 창에 같이 나온다.
- 문의 이메일을 바꿀 때는 `policyDocuments.ts`의 `CONTACT_EMAIL`만 고친다.

## 헷갈리기 쉬운 것

- 메뉴에 있던 `Cmd+K Cmd+R` 표기는 실제로 동작하지 않는 단축키라 지웠다.

## 한계·다음 이슈

- 문의 내용은 서버에 저장하지 않는다.
- Help → About은 아직 모양만 있다.
