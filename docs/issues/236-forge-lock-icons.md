# #236 대장간 무기 잠금·각성 버튼 봉인과 게임 아이콘 그림

- 이슈: #236 · 담당: Luvys99 · 작성일: 2026-12-23

## 한 줄 요약

아끼는 무기를 잠글 수 있고, 만들기·각성 버튼이 헷갈리지 않게 바뀌고, 게임 5개의 아이콘이 모두 그림이 됐다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | 무기고 표에 `lock` 칸(자물쇠). 잠근 무기는 Delete가 눌리지 않는다 |
| 화면 | `new_checkpoint()` 버튼을 표 위로. 가득 찼다는 안내는 버튼 옆에 |
| 화면 | 에픽 이상은 +1이어도 두 번 눌러야 팔린다. 표 번호는 1번부터 |
| 화면 | 각성 버튼: 평소에는 점선과 자물쇠(봉인), 각성할 수 있는 +20이면 보라색으로 빛난다 |
| 화면 | Extensions의 HTTP 상태 코드·포트 번호·지뢰찾기 로고 그림 |
| api | `updateForgeWeaponLock` — `PUT`·`DELETE /api/forge/weapons/{weaponId}/lock` |

## 흐름

```
사용자: 무기고 표에서 자물쇠 클릭
 → ForgeCheckpointCells: 눌러 둔 팔기 확인(Confirm)을 취소하고 forge.toggleLock(weapon)
 → useForge.toggleLock → api/forge.ts: 잠그면 PUT, 풀면 DELETE   (실패하면 로그에 오류 한 줄)
 → 화면: 자물쇠가 금색으로 닫히고 그 줄의 Delete가 막힌다. 로그에 hero.protected = True
```

## 핵심 컴포넌트·함수

### `ForgeCheckpointCells`의 `needsSellConfirm(weapon)`

- 하는 일: 팔기 전에 한 번 더 물을 무기인지 정한다
- 왜: 갓 뽑은 +1 레전더리도 한 번에 팔렸다. 일반·희귀 +1은 뽑고 바로 파는 일이 잦아 한 번에 팔리게 둔다

```ts
return weapon.level > 1 || PRECIOUS_RARITIES.includes(weapon.rarity)
```

### `ForgeTrainCell`의 `isAwakenReady`

- 하는 일: 고른 무기가 각성할 수 있을 때만 `.awaken`, 아니면 `.sealed` 모습으로 그린다
- 왜: 전에는 막힌 버튼도 어두운 보라색이라 누를 수 있어 보였다. 레전더리·특별은 다음 등급이 없어 +20이어도 "최종 등급"으로 봉인돼 있다

## 한계·다음 이슈

- 백엔드 # 먼저 배포되어야 한다. 옛 서버에는 잠금 API가 없어 자물쇠를 누르면 오류가 난다
- 잠금은 파는 것만 막는다. 강화하다 부서지는 것은 막지 못한다
- 봉인이 풀리는 움직임은 정지 화면으로만 확인했다
