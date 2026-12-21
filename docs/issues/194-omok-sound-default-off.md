# #194 오목 효과음 처음에는 꺼진 채로 시작하기

- 이슈: #194 · 담당: 영서 · 작성일: 2026-12-22

## 한 줄 요약

오목 효과음(돌 놓는 소리, 이긴 소리)은 처음에 꺼져 있다. 설정에서 [소리]를 켜면 새로고침해도 켜진 채로 남는다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 바뀐 것 | `useOmokBattle` — 효과음 기본값 `true` → `false` |
| 바뀐 것 | 효과음 저장 이름 `omok.sound` → `omok.soundOn` (브라우저 저장소 키 `teum.omok.soundOn`) |

## 흐름

```
오목 화면 열림 → useOmokBattle → useStoredState('omok.soundOn', false)
     → 저장된 값이 있으면 그 값, 없으면 false (소리 꺼짐)
대국 중 [소리] 체크 → setIsSoundOn(true) → 저장소에 true
     → 돌이 놓이면 playStoneSound, 이기면 playWinSound
새로고침 → 저장된 true를 읽어 켜진 채로 시작
```

## 핵심 컴포넌트·함수

### `useStoredState('omok.soundOn', false, isBoolean)`

- 하는 일: 효과음 설정을 브라우저에 저장하고 읽는다
- 왜 이름까지 바꿨나: `useStoredState`는 화면이 열리면 지금 값을 바로 저장한다. 그래서 오목 화면을 한 번이라도 연 브라우저에는 스위치를 만진 적이 없어도 옛 기본값 `true`가 `omok.sound`에 저장돼 있다. 기본값만 바꾸면 그 브라우저들에서는 계속 소리가 난다

```ts
const [isSoundOn, setIsSoundOn] = useStoredState(
  'omok.soundOn',
  false,
  isBoolean,
)
```

## 확인한 결과

로컬 BE와 `npm run dev`에서 헤드리스 Chrome(백)과 node WebSocket 클라이언트(흑)로 대국했다. Chrome에는 예전 브라우저처럼 `teum.omok.sound = true`를 미리 넣었다. 소리는 `OscillatorNode.start`가 불린 횟수로 셌다.

| 상황 | 소리 스위치 | 소리 낸 횟수 |
| --- | --- | --- |
| 매칭 직후 | 꺼짐 | 0 |
| 소리 꺼진 채 흑이 둠 | 꺼짐 | 0 |
| 스위치를 켜고 내가 둠 | 켜짐 | 1 |
| 새로고침 뒤 흑이 둠 | 켜짐 | 1 |

## 한계·다음 이슈

- 직접 소리를 켜 두었던 사람도 이번 배포 뒤에는 꺼진 채로 시작해서 다시 켜야 한다
- 옛 키 `teum.omok.sound`는 브라우저에 남는다. 읽는 곳이 없어 동작에는 영향이 없다
