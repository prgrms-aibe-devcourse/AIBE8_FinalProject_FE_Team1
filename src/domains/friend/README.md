# 친구·차단 (`domains/friend/`)

이 도메인의 내용을 둔다: 데이터 받아 오기(훅). 화면 컴포넌트는 `vscode/`에 있다. 서버 요청 함수는 `api/friend.ts`, `api/block.ts`에 둔다.

## 맡는 기능

- 친구 코드로 친구 추가, 친구 목록, 친구 삭제
- 회원 차단, 차단 목록, 차단 풀기

## 다른 도메인이 쓰는 법

- 친구를 고르는 화면(채팅·게임)은 `useFriends()`의 `friends`를 쓴다. 상대는 `memberId`로 가리킨다
- 차단 버튼을 붙일 화면(채팅·커뮤니티)은 `api/block.ts`의 `createBlock(memberId)`를 부른다

## VSCode 화면에서 보이는 곳

- 마이페이지 모달의 Friends 목차 (톱니바퀴 메뉴 Friends로도 연다)
