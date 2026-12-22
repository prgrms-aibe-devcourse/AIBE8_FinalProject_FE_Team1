# #197 오목 대전 남은 시간 잘 보이게 하기

- 이슈: #197 · 담당: 영서 · 작성일: 2026-12-22

## 한 줄 요약

오목 대전 위쪽 줄의 한 수 남은 시간을 크고 굵게 테두리 안에 보여 주고, 10초 이하로 남으면 빨간색으로 바꾼다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | 위쪽 줄 "내 차례 / 상대 차례" 옆 남은 시간: 13px 회색 → 20px 굵은 글자 + 테두리 |
| 화면 | 남은 시간이 10초 이하면 글자와 테두리가 빨간색(`--vscode-errorForeground`) |
| 바뀐 것 | `OmokScreen` — 남은 시간이 수 표시와 같이 쓰던 `.count` 대신 `.timer`, 10초 이하면 `.urgent`를 더한다. 기준은 상수 `URGENT_SECONDS = 10` |
| 바뀐 것 | `OmokScreen.module.css` — `.timer`, `.urgent` 추가. 작은 창(`@container (max-width: 480px)`)에서는 `.timer`를 13px로 |

## 흐름

```
매칭·돌 두기·시간 초과 → 서버가 판(deadline: 이번 수 마감 시각)을 보냄
 → useOmokBattle: 250ms마다 now를 바꾸고 remainingSeconds = 마감까지 남은 초(올림)
 → OmokScreen: remainingSeconds를 .timer로 그림
      remainingSeconds <= URGENT_SECONDS(10) → .urgent 추가 → 빨간색
 → 다음 차례가 시작되면 deadline이 새로 와 30초부터 → .urgent가 빠져 원래 색
판이 끝나면 남은 시간 대신 결과 글자를 보여 준다 (예전과 같음)
```

## 핵심 컴포넌트·함수

### `OmokScreen`의 남은 시간 표시

- 하는 일: 남은 초를 따로 눈에 띄는 모양으로 그리고, 얼마 안 남으면 빨갛게 한다
- 왜 `.count`를 고치지 않고 `.timer`를 새로 만들었나: `.count`는 "12수", "상대 연결 끊김 N초"도 같이 쓴다. 남은 시간만 키워야 한다
- 왜 `tabular-nums`(숫자마다 폭을 같게 하는 글꼴 설정): 숫자 폭이 다르면 초가 줄 때마다 글자가 좌우로 흔들린다

```tsx
<span
  className={`${styles.timer} ${omok.remainingSeconds <= URGENT_SECONDS ? styles.urgent : ''}`}
>
  {omok.remainingSeconds}초
</span>
```

## 확인한 결과

로컬 BE와 `npm run dev`에서 헤드리스 Chrome 두 개(테스트 계정 2개)로 매칭하고, 흑이 두지 않고 기다렸다.

| 상황 | 글자 | class | 색 |
| --- | --- | --- | --- |
| 매칭 직후 | 29초 | `timer` | rgb(204, 204, 204) |
| 10초 남음 | 10초 | `timer urgent` | rgb(248, 81, 73) 빨강 |
| 시간 초과로 다음 차례 | 31초 | `timer` | rgb(204, 204, 204) |
| 작은 창, 10초 남음 | 10초 | `timer urgent` | 빨강, 판 크기 그대로 |

## 한계·다음 이슈

- 다음 차례가 시작된 직후 잠깐 31초로 보였다. 남은 초를 올림으로 세서, 서버와 브라우저 시계가 조금만 어긋나도 30을 넘는다. 이번 변경 전부터 있던 동작이다
- 시간이 얼마 안 남았을 때 소리로 알리는 것은 하지 않았다
