# #352 대장간 무기고 표에서 대표 무기 바로 설정

- 이슈: #352 · 담당: 영서 · 작성일: 2026-12-31

## 한 줄 요약

무기고 표에서 `*`를 누르면 바로 대표 무기가 된다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | 무기고 표의 default 칸이 `True`/`False` 글자에서 `*` 버튼으로 바뀜. 대표 무기는 금색, 나머지는 흐린 색 |
| 바뀐 것 | `ForgeTrainCell` — 겹치는 Set as default 버튼을 없앰 |
| 바뀐 것 | `ForgeScreen` — 사용법에 `*` 버튼과 +20 자동 잠금 안내를 적음 |

## 흐름

```
사용자: 무기고 표에서 * 클릭
 → ForgeCheckpointsCell (컴포넌트)
 → useForge: changeRepresentative(weapon)
 → api/forge.ts: PUT /api/forge/weapons/{weaponId}/representative
 → 화면: 누른 무기의 *가 금색이 되고 앞의 대표 무기는 흐려짐
```

## 핵심 컴포넌트·함수

### `ForgeCheckpointsCell`

- 하는 일: 표의 줄마다 대표·잠금·팔기 버튼을 보여 준다
- 왜: 대표 버튼이 강화 셀에 있어 찾기 어려웠다. 잠금·팔기와 같은 줄에 두면 무기마다 바로 바꿀 수 있다

```tsx
disabled={weapon.representative || forge.isBusy}
aria-pressed={weapon.representative}
```

## 다른 사람이 쓰는 법

- 표 안에서 켜고 끄는 작은 버튼은 `styles.rowToggle`을 쓰고, 켜졌으면 `styles.on`을 더한다

## 헷갈리기 쉬운 것

- 대표 무기의 `*`는 눌리지 않는다. 다른 무기의 `*`를 눌러야 바뀐다
- +20 자동 잠금은 서버가 한다(백엔드 #450). 화면은 받은 `weapon.locked`를 보여 주기만 한다
