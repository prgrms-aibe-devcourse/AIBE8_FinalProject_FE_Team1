# #72 새로고침하면 설정이 처음으로 돌아간다

- 이슈: #72 · 담당: 영서 · 작성일: 2026-12-10

## 한 줄 요약

설정 탭에서 바꾼 값(글자 크기·Title Bar Style·Z 키 방식)과 끌어서 바꾼 패널 크기가 브라우저에 저장돼, 새로고침해도 그대로 남는다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 새 훅·함수 | `useStoredState(key, 처음 값, isValid)` — useState처럼 쓰고, 값을 localStorage `readme.<key>`에 저장·불러오기 |
| 새 훅·함수 | `isNumber`, `isOneOf([...])` — 저장된 값이 쓸 수 있는 값인지 확인 |
| 바뀐 것 | `Workbench` — `platform`·`fontSize`·`revealMode`를 `useStoredState`로 |
| 바뀐 것 | `useResizableSize` — `SizeLimits.storageKey`로 사이드바·터미널·AI agent 창 크기 저장 |
| 바뀐 것 | `PLATFORMS`, `REVEAL_MODES` 목록을 만들어 타입과 확인에 같이 씀 |

## 흐름

```
처음 그릴 때
 → useStoredState: localStorage에서 읽기 → isValid면 그 값, 아니면(없음·깨진 값) 처음 값
값이 바뀔 때
 → useEffect: localStorage에 JSON으로 저장
```

## 다른 사람이 쓰는 법

- 새로고침해도 남아야 하는 값은 `useState` 대신 `useStoredState('이름', 처음 값, 확인 함수)`를 쓴다.
- 테마(#68·#70·#71)도 이 훅으로 저장한다.

## 헷갈리기 쉬운 것

- 확인 함수가 필요한 이유: 저장된 값은 예전 형식이거나 사용자가 직접 고칠 수 있다. 예) fontSize가 999면 처음 값 16을 쓴다.

## 한계·다음 이슈

- 로그인 사용자 설정을 서버에 저장하는 것은 추가 기능(THEME-04).
- 사이드바·터미널을 닫았는지(보이는지)는 저장하지 않는다 (VSCode처럼 다시 열면 보인다).
