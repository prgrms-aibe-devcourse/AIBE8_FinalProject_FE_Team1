# #313 기술 블로그 회사마다 다른 위장 코드 보여 주기

- 이슈: #313 · 담당: 현정 · 작성일: 2026-12-29

## 한 줄 요약

기술 블로그 회사 파일을 번갈아 열어도 회사마다 다른 위장 코드가 보인다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | `buzzvil`은 제휴사 표, `oliveyoung`은 알림 설정, `inflab`은 온보딩 코드로 바뀌었다 (테마 6개 모두) |
| 바뀐 것 | `ROLE_BY_FILE_NAME` (`folderThemes/disguiseRoles.ts`) — 회사 8곳의 역할을 정했다 |
| 테스트 | `disguiseRoles.test.ts` — 회사 8곳의 역할이 서로 다른지 확인한다 |

## 흐름

```
사용자: 탐색기에서 src/tech-blog/buzzvil.tsx 클릭
 → EditorArea: layout.toDisguiseCode(path)
 → toDisguiseRole: 파일 이름을 'buzzvil'로 바꿔 ROLE_BY_FILE_NAME에서 찾는다 = 'partnerTable'
 → 화면: 지금 테마의 언어로 된 제휴사 표 코드
```

## 핵심 컴포넌트·함수

### `toDisguiseRole()`

- 하는 일: 파일 이름으로 위장 코드의 역할을 고른다.
- 왜: 전에는 회사 이름의 글자로 역할을 골라서 토스와 버즈빌과 올리브영이 같은 코드였다.
- LY와 인프랩도 같은 코드였다.

## 다른 사람이 쓰는 법

- 회사를 추가하면 `ROLE_BY_FILE_NAME`에 역할을 적는다.
- 키는 서버가 주는 `fileName`에서 `-`와 `_`를 빼고 소문자로 쓴다.
- 적지 않으면 이름의 글자로 역할을 골라서 다른 회사와 겹칠 수 있다.

## 한계·다음 이슈

- 역할이 9종이라 회사 파일과 뉴스 파일은 같은 코드가 나올 수 있다. 예: `buzzvil`과 `bigtech`
- 우아한형제들은 운영에서 꺼져 있어 정하지 않았다. 다시 켜면 다른 회사와 겹칠 수 있다.
