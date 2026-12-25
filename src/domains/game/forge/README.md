# 천년의 대장간 (`domains/game/forge/`)

무기 강화 미니게임 (#207). 화면 컴포넌트는 `vscode/Forge*.tsx`, 서버 요청은 `api/forge.ts`에 있다.

## 기준

- 규칙·숫자: 백엔드 dev `docs/forge/README.md`. 화면은 숫자를 적지 않고 `GET /api/forge/catalog`로 받아 쓴다
- 무기 구성(61종)·그림: 디자인 시안 v2 (`millennium-forge/src/main/resources/static/forge/design/`). 표는 백엔드 `docs/forge/weapons.md`
- 무기를 팔거나 부순 뒤 바뀌는 값(대표 무기·계정 전투력 보너스)은 화면에서 계산하지 않고 `useForge.ts`의 `reload`가 서버에서 다시 받는다
- 무기를 바꿀 때는 시안 `roster.js`를 먼저 고치고, 이 폴더의 `roster.ts`·`weaponForms.ts`에 같이 옮긴다

## 파일

| 파일                    | 하는 일                                                                                      |
| ----------------------- | -------------------------------------------------------------------------------------------- |
| `roster.ts`             | 무기 61종의 종류·희귀도·기운 색·모습별 이름과 설명 (시안 roster.js)                          |
| `pixel.ts`              | 60×90 격자에 점을 찍는 도트 그림 도구 (시안 pixel.js)                                        |
| `weaponForms.ts`        | 무기마다 모습 5가지를 그리는 함수 `DRAW` (시안 forms.js)                                     |
| `weaponArt.ts`          | `weaponSvg(code, 단계)`: 도트 그림에 기운·빛줄기를 씌운 SVG 글자 (시안 weapon-art-v2.js)     |
| `battle.ts`             | 서버가 준 타격값을 전투 장면(친 쪽·체력·운)으로 바꾼다. 재생은 `vscode/ForgeBattle.tsx`      |
| `useForge.ts`           | 내 정보·무기고·결투 데이터와 버튼 동작 (출석·만들기·강화·팔기·각성·대표 무기·결투)           |
| `useForgeRanking.ts`    | 무기 랭킹 (오목 랭킹과 같은 `usePagedRanking`)                                               |
| `useForgeCollection.ts` | 도감                                                                                         |
| `forgeSession.ts`       | 로그인한 회원이 바뀌면 화면을 다시 받게 하는 신호 (Workbench가 `resetForgeSession`을 부른다) |

시안 JS를 TypeScript로 옮기면서 바꾼 것: 타입을 붙였고, 쓰지 않던 함수(`redWaves`)를 뺐고,
원작 캐릭터 이름이던 기운 색 이름(`frieren`·`fern`)을 `whiteMana`·`violetMana`로 바꿨다.
