# #230 대장간 새 규칙 화면 반영

- 이슈: #230 · 담당: Luvys99 · 작성일: 2026-12-23

## 한 줄 요약

무기 목록의 줄마다 팔기 버튼이 생기고, 한 번에 두 단계 오르는 도약과 계정 전투력 보너스가 화면에 보인다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | 무기고 표의 줄 끝에 `Delete +가격`. +1은 한 번, +2부터는 두 번 눌러야 팔린다. 대표 무기도 판다 |
| 화면 | 무기고가 가득 차면(5자루) `new_checkpoint()`가 막히고 이유가 보인다 |
| 화면 | 다음 강화 확률에 `jump +2`, 결과 로그에 `⇈ jump`, 버튼에 금빛 물결 |
| 화면 | 무기 정보에 `bonus`(계정 전투력 보너스), 결투 셀 점수 옆에 보너스 |
| 화면 | 사용법 셀을 새 규칙으로 고침. 숫자는 규칙표(catalog)에서 받는다 |
| api | `src/api/forge.ts` — `JUMP`, `jump`, `powerBonus`, `powerBonusTotal`, `powerBonusPerMastery` |
| 바뀐 것 | `ForgeTrainCell` — 팔기 버튼을 `ForgeCheckpointCells`의 표로 옮겼다 |

## 흐름

```
사용자: 무기고 표에서 [Delete +1,060 cr] 클릭
 → ForgeCheckpointCells.handleSell
     - +2 이상이고 처음 누름 → 버튼이 Confirm으로 바뀜 (2.5초 동안 안 누르면 원래대로)
     - +1이거나 두 번째 누름 → useForge.sell(weapon)
 → api/forge.ts: POST /api/forge/weapons/{weaponId}/sell   (실패하면 로그에 오류 한 줄)
 → useForge.reload: 내 정보와 무기고를 서버에서 다시 받는다
 → 화면: 줄이 사라지고 받은 골드가 떠오른다. 대표 무기를 팔았으면 다음 대표가 True로 보인다
```

## 핵심 컴포넌트·함수

### `useForge`의 `reload()`

- 하는 일: 내 정보와 무기고를 다시 받고, 고르고 있던 무기가 남아 있으면 그대로 고른다
- 왜: 무기를 팔거나 부수면 대표 무기와 계정 보너스가 서버 규칙대로 바뀐다. 그 규칙을 화면에서 또 계산하면 서버와 어긋날 수 있다

```ts
setSelectedId((previous) =>
  myWeapons.some((weapon) => weapon.id === previous)
    ? previous
    : (myProfile.representativeWeaponId ?? myWeapons[0]?.id),
)
```

### `ForgeCheckpointCells`의 `handleSell(weapon)`

- 하는 일: 무기 단계에 따라 한 번 또는 두 번 눌러 팔게 한다
- 왜: 뽑고 바로 파는 일은 잦아서 한 번에 되어야 하고, 키운 무기는 실수로 팔면 되돌릴 수 없다

```tsx
if (weapon.level > 1 && sellArmedId !== weapon.id) {
  setSellArmedId(weapon.id)
  return
}
```

## 헷갈리기 쉬운 것

- `event.stopPropagation()`: 버튼 클릭이 바깥 줄로 번지지 않게 막는다. 없으면 팔기를 누를 때 그 줄의 무기도 골라진다

## 한계·다음 이슈

- 백엔드 #326이 먼저 배포되어야 한다. 옛 서버에는 `jump`와 `powerBonus`가 없다
- 일반 무기가 처음 +20이 됐을 때의 `★ mastered` 로그와 +20 각성은 화면에서 직접 보지 못했다 (백엔드 테스트로만 확인)
