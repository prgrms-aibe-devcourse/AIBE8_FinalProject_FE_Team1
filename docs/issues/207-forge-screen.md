# #207 천년의 대장간 화면

- 이슈: #207 · 담당: 영서 · 작성일: 2026-12-22

## 한 줄 요약

Extensions의 「천년의 대장간」을 누르면 웹 페이지 탭(작은 창 포함)에 대장간 화면이 열리고, 출석·무기 만들기·강화·결투·랭킹·도감을 할 수 있다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | 위쪽: 제목·골드·[출석] / 알림 한 줄 / 탭 [대장간·결투·랭킹·도감] |
| 화면 | 대장간 탭: 왼쪽 고른 무기 큰 그림 + 다음 강화 확률 + [강화·각성·대표 무기로·팔기], 오른쪽 무기고 칸 + [무기 만들기] |
| 화면 | 결투 탭(대표 무기·[결투하기]·최근 결투), 랭킹 탭(닉네임 검색·더 보기), 도감 탭(무기마다 모습 5칸, 모르는 칸은 그림자) |
| 새 컴포넌트 | `ForgeScreen`(전체·탭), `ForgeArmory`, `ForgeDuelPanel`, `ForgeRankingPanel`, `ForgeCollectionPanel`, `ForgeWeaponArt`(무기 그림 한 장) |
| 새 훅·함수 | `useForge` — 내 정보·무기고·결투와 버튼 동작 / `useForgeRanking` / `useForgeCollection` / `resetForgeSession` |
| 그림 | 디자인 시안 v2(millennium-forge `design/`)를 `domains/game/forge/`에 TypeScript로 옮김: `roster.ts`·`pixel.ts`·`weaponForms.ts`·`weaponArt.ts` |
| api | `api/forge.ts` — `/api/forge/catalog·me·attendance·weapons·weapons/{weaponId}/enhance·awaken·sell·representative·duels·ranking·collection` |
| 바뀐 것 | `GameScreen` — `forge`면 `ForgeScreen` / `Workbench` — 회원이 바뀌면 `resetForgeSession()` |
| 바뀐 것 | `useOmokRanking` → 받기·검색·더 보기를 `usePagedRanking`으로 빼서 대장간 랭킹과 같이 쓴다 |

## 흐름

```
사용자: Extensions에서 「천년의 대장간」 클릭
 → GameScreen(page='forge') → ForgeScreen
 → useForge: ① GET /api/forge/me (처음 온 사람이면 서버가 첫 무기를 준다)
             ② catalog·weapons·duels를 한꺼번에 받음
             (401이면 "로그인하면 대장간에 들어갈 수 있습니다", 그 밖의 실패면 서버 문장)
 → 화면: 골드·무기고·대표 무기 큰 그림

사용자: [강화] 클릭
 → useForge.enhance → POST /api/forge/weapons/{weaponId}/enhance
 → 결과(SUCCESS·KEEP·DOWN·DESTROY)를 알림 한 줄로, 무기·골드를 새 값으로
   (부서지면 무기고에서 빠짐 / 골드 부족 등 409는 서버 문장을 빨간 알림으로)

사용자: 로그인·로그아웃·다른 계정
 → Workbench: memberId가 바뀜 → resetForgeSession()
 → useForge: session 값이 바뀌어 처음부터 다시 받음 (이전 회원 골드·무기가 남지 않음)
```

## 핵심 컴포넌트·함수

### `useForge()` (domains/game/forge/useForge.ts)

- 하는 일: 화면 데이터와 버튼 7개(출석·만들기·강화·팔기·각성·대표 무기·결투). 버튼은 서버가 돌려준 값으로 화면을 바꾼다 (목록을 다시 받지 않는다).
- 왜: 버튼마다 "보내는 동안 막기 → 실패면 서버 문장"이 같아서 `run`으로 한 번만 쓴다.

```ts
const run = async (action: () => Promise<void>) => {
  if (isBusy) return
  setIsBusy(true)
  try { await action() } catch (error) { setNotice({ text: toErrorMessage(error), tone: 'bad' }) }
  finally { setIsBusy(false) }
}
```

### `weaponSvg(code, level)` (domains/game/forge/weaponArt.ts)

- 하는 일: 무기 code와 단계로 SVG 글자를 만든다. 본체는 60×90 도트 그림(캔버스 → 이미지), 기운·빛줄기는 SVG 필터. `ForgeWeaponArt`가 이 글자를 그대로 그린다.
- 왜: 디자인 시안을 그대로 옮겨 시안과 화면이 같게 보이게 했다. 무기 구성을 바꿀 때는 시안 `roster.js`를 먼저 고치고 이 폴더에 같이 옮긴다 (forge/README.md).

```tsx
const svg = weaponSvg(kind, level, { animate, silhouette })
<div className={styles.svg} dangerouslySetInnerHTML={{ __html: svg }} />
```

### `resetForgeSession()` / `useForgeSession()` (domains/game/forge/forgeSession.ts)

- 하는 일: 회원이 바뀐 횟수. 바뀌면 `useForge`의 useEffect가 다시 받는다.
- 왜: 탭을 열어 둔 채 로그인하면 "로그인하면…"에 머물렀다. 도메인끼리는 import하지 않아서(member → game) 오목의 `resetOmokBattle`처럼 Workbench가 알려 준다.

### `usePagedRanking(getPage)` (domains/game/usePagedRanking.ts)

- 하는 일: 20명씩 받는 랭킹 목록(검색·더 보기). 어떤 랭킹인지는 api 함수를 넘겨 정한다.
- 왜: 오목 랭킹과 받는 API만 달라서 복사하지 않고 나눴다. `useOmokRanking`은 `usePagedRanking(getOmokRanking)` 한 줄이 됐다.

## 헷갈리기 쉬운 것

- `useSyncExternalStore`: React 밖의 값(여기서는 회원이 바뀐 횟수)을 읽고, 바뀌면 그 값을 쓰는 화면을 다시 그린다.
- `dangerouslySetInnerHTML`: 글자로 된 HTML·SVG를 그대로 넣는다. 밖에서 받은 글자를 넣으면 위험해서 이름이 길다. 여기서는 우리 코드가 만든 그림만 넣는다.

## 한계·다음 이슈

- 서버 dev는 아직 옛 무기 구성(18종, 모습 4가지)이라 v2에 없는 code(`ELVEN`·`CRESCENT` 등)는 그림 대신 이름표가 나온다. 서버를 v2(61종, 모습 5가지, 레전더리·특별)로 바꾸는 작업이 병합되면 그림이 다 나온다.
- 결투는 더미하고만 한다 (친구 결투는 서버 다음 이슈).
- 추억의 서고(`GET /api/forge/memories`)는 api 함수만 있고 화면은 아직 없다.
- 무기를 바꿀 때 시안(roster.js·forms.js)과 이 폴더(roster.ts·weaponForms.ts)를 둘 다 고쳐야 한다.
