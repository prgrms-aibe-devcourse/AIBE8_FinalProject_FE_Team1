# #186 오목 화면에 닉네임과 전적 보여 주기

- 이슈: #186 · 담당: 영서 · 작성일: 2026-12-21

## 한 줄 요약

처음 화면의 "대국" 카드 아래 "내 전적" 카드에 닉네임·전적·승률·최근 5판이, 매칭 직후 "상대: 닉네임"이, 대국 중 대국자 칸에 두 사람의 닉네임과 전적이 보인다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 화면 | 처음 화면 "내 전적" 카드(`OmokLobby`): 내 닉네임, "3승 1패", 승률, 최근 5판(승·패·무 · 상대 · 수). 비로그인이면 안내 한 줄 |
| 화면 | 대국 중 대국자 칸: 닉네임(나) + 아래 작은 글씨로 전적 |
| 화면 | "상대를 찾았습니다" 아래 "상대: 닉네임 · 나는 흑" |
| 새 컴포넌트 | `OmokRecordPanel` — 내 전적 카드 안 |
| 새 함수 | `loadMyOmokRecord` — 내 전적을 받아 store에 둔다. `omokRecord.ts` — 전적·승률 글자 만들기 |
| api | `GET /api/games/records/me` (BE #271). WebSocket `MATCHED`에 `black`, `white` |

## 흐름

```
오목 화면 열림 → useOmokBattle useEffect([]) → loadMyOmokRecord → GET /api/games/records/me
     → 성공: store.myRecord → OmokRecordPanel
     → 401(비로그인): myRecord = undefined → "로그인하면 닉네임과 전적이 보입니다."
매칭됨(MATCHED) → store.players = { BLACK, WHITE } → 대국자 칸에 닉네임·전적
판이 끝남(useOmokBattle이 PLAYING → 끝남을 봄) → loadMyOmokRecord로 다시 받기
회원이 바뀜(resetOmokBattle) → 전적 비우고, 화면이 열려 있으면 바로 다시 받기
```

## 핵심 컴포넌트·함수

### `loadMyOmokRecord()`

- 하는 일: 내 전적을 받아 store에 넣는다. 받는 사이 회원이 바뀌면(`connectionGeneration`이 오르면) 결과를 버린다
- 왜 store에: 회원이 바뀔 때 판과 함께 비워야 해서, 이미 회원 교체를 처리하는 `omokBattleStore`에 둔다

## 헷갈리기 쉬운 것

- 대국자 칸의 전적은 **이 판을 두기 전** 기준이다. 판이 끝나도 바뀌지 않고, 처음 화면 패널은 다시 받은 값으로 바뀐다
- 작은 창(360×270)에서는 "내 전적" 카드를 숨긴다 ("대국" 카드만)

## 한계·다음 이슈

- 프로필 이미지(기본 캐릭터·등록)는 다음 이슈
