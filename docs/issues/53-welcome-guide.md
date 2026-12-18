# #53 Welcome 탭 안내가 새 사용법과 다르다

- 이슈: #53 · 담당: 영서 · 작성일: 2026-12-10

## 한 줄 요약

Welcome 탭 아래에 Get Started 칸 4개(파일 열기·Z 키·Command Palette·터미널)를 넣어 처음 온 사람이 쓰는 법을 바로 알 수 있다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | Welcome 탭 Start·Recent 아래 Get Started. 칸마다 아이콘·설명·예시(코드 모양) |
| 새 훅·함수 | `getGuideItems(shortcut)` — 안내 4개. 단축키는 OS에 맞게 바뀐다 (Mac `⌘P`·`⌘J` / Windows `Ctrl+P`·`Ctrl+J`) |
| 바뀐 것 | `WelcomePage` — `useShortcutFormatter`로 단축키 표기 |

## 흐름

```
사용자: 접속 → Welcome 탭
 → WelcomePage: getGuideItems(shortcut)로 안내 4칸을 그림
 → 화면: 파일 열기(src/news/ai.tsx) / Z / ⌘P news/ai:엔비디아 / ⌘J cd·ls·cat·help
```

## 다른 사람이 쓰는 법

- 새 사용법이 생기면 `getGuideItems`에 `{ icon, title, description, examples }` 한 개를 추가한다. icon은 Codicon 이름.

## 한계·다음 이슈

- 안내 칸은 눌러도 아무 일도 하지 않는다 (VSCode Walkthroughs처럼 열리는 기능은 없음).
