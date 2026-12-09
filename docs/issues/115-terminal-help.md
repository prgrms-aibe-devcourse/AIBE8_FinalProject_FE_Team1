# #115 터미널 help에서 명령어 목록을 한눈에 보기 어렵다

- 이슈: #115 · 담당: 영서 · 작성일: 2026-12-10

## 한 줄 요약

`help`가 명령어를 파일 / 뉴스 / 기타로 묶어 보여 주고, `help <명령어>`로 사용법과 예시를 볼 수 있다. 한글이 섞여도 설명 칸이 맞는다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | `help` 묶음 목록, `help grep` 사용법·예시, 없는 명령어면 `Type "help" to see commands.` 안내 |
| 새 훅·함수 | `terminalHelp.ts` — `getHelp`(묶음 목록), `getCommandHelp`(명령어 하나의 사용법·예시) |
| 바뀐 것 | 사용법을 문자열 대신 `{ syntax, description, example }`로 적음 (`fileCommands`, `newsCommands`) |
| 바뀐 것 | `TerminalCommand`에 `groupName` 추가, `getTextWidth`를 `terminalCommand.ts`로 옮겨 터미널과 같이 씀 |

## 흐름

```
사용자: help 입력
 → runTerminalCommand → getHelp(USAGE_GROUPS)
 → 가장 긴 사용법의 칸 수 + 2칸에 맞춰 설명 시작 (한글은 2칸으로 계산)
사용자: help grep 입력
 → getCommandHelp: 첫 단어가 grep인 사용법만 골라 '사용법' / '예시'로 보여 줌
```

## 다른 사람이 쓰는 법

- 새 도메인 명령어는 `usage`에 `{ syntax, description, example }`을 적고 `groupName`(help 묶음 이름)을 정하면 help에 자동으로 나온다.
- 띄어쓰기로 칸을 맞추지 않아도 된다. 칸은 `getHelp`가 계산한다.

## 한계·다음 이슈

- `news` 하위 명령(`help news ls`)은 따로 보지 않고 `help news`에서 news 사용법 전체를 보여 준다.
