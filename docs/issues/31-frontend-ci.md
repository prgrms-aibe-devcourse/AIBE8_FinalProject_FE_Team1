# #31 PR마다 프론트 검사를 자동으로 실행하는 CI 추가

- 이슈: #31 · 담당: 영서 · 작성일: 2026-12-04

## 한 줄 요약

dev·main으로 PR을 올리거나 병합되면 GitHub Actions가 프론트 검사 4가지(lint·typecheck·build·format:check)를 자동으로 돌리고, 통과해야 병합할 수 있다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 새 파일 | `.github/workflows/frontend-ci.yml` — 검사 job `frontend check` |
| 문서 | docs/FRONTEND.md 「PR 올리기 전」 한 줄 → 「검사 (CI)」 섹션 |

- CI(지속적 통합): 코드를 올릴 때마다 서버가 자동으로 검사해 주는 것.
- GitHub Actions: GitHub이 제공하는 CI. `.github/workflows/`의 yml 파일대로 실행한다.

## 흐름

```
개발자: 기능 브랜치를 push하고 dev(또는 main)로 PR 열기 / 새 커밋 push
 → GitHub Actions: frontend-ci.yml 실행
      (같은 PR에서 이전 검사가 돌고 있으면 취소하고 새 커밋만 검사)
 → ubuntu 서버에서 frontend/ 기준으로
      checkout → Node 24 설치(npm 캐시) → npm ci
      → npm run lint → typecheck → build → format:check
      (하나라도 실패하면 그 단계에서 멈추고 ❌)
 → PR 아래 'frontend check' ✅ / ❌
 → ✅여야 Merge 버튼이 열림 (브랜치 보호 규칙, #33)
 → 병합되어 dev·main에 push될 때 한 번 더 검사
```

## 핵심 설정

### 언제 도는가 (`on`)

- 하는 일: dev·main으로 가는 PR, dev·main에 push(병합)될 때 실행한다.
- 왜 main도: 처음엔 dev만이었는데, main도 보호 규칙에서 `frontend check` 통과를 요구해서 main으로 가는 PR에서도 돌게 했다 (같은 PR의 마지막 커밋).

```yaml
on:
  pull_request:
    branches: [dev, main]
  push:
    branches: [dev, main]
```

### `concurrency`

- 하는 일: 같은 브랜치에 새 커밋이 오면 이전 검사를 멈추고 새 커밋만 검사한다.
- 왜: 지난 커밋 결과는 어차피 필요 없어서, 기다리는 시간과 Actions 사용량을 줄인다.

```yaml
concurrency:
  group: frontend-ci-${{ github.ref }}
  cancel-in-progress: true
```

### 검사 job `frontend check`

- 하는 일: `frontend/`에서 `npm ci` 후 4가지 검사를 순서대로 실행한다.
- 왜 이 이름이 중요한가: 브랜치 보호 규칙이 이 이름(`frontend check`)으로 "통과해야 병합"을 건다. 이름을 바꾸면 보호 규칙도 같이 바꿔야 한다.
- `npm ci`: `package-lock.json`에 적힌 버전 그대로 설치하는 명령. 왜 `npm install`이 아닌지: lock 파일 버전 그대로 설치해서 내 컴퓨터와 CI가 같은 버전으로 검사한다.

```yaml
check:
  name: frontend check
  defaults:
    run:
      working-directory: frontend
```

| 명령어 | 도구 | 무엇을 검사하나 |
| --- | --- | --- |
| `npm run lint` | oxlint | 실수하기 쉬운 코드 습관 (안 쓰는 변수 등) |
| `npm run typecheck` | TypeScript (`tsc -b`) | 타입이 맞는지 |
| `npm run build` | Vite | 배포할 파일이 실제로 만들어지는지 |
| `npm run format:check` | Prettier | 코드 모양이 팀 규칙과 같은지 |

## 다른 사람이 쓰는 법

- PR 아래 `frontend check`가 ✅여야 병합한다.
- ❌면 Details → 빨간 단계를 열어 로그를 본다. 포맷 실패면 `frontend/`에서 `npm run format` 후 다시 커밋한다.
- 기다리기 싫으면 올리기 전에 `frontend/`에서 같은 4개 명령을 직접 돌린다.

## 헷갈리기 쉬운 것

- **실패 확인을 어떻게 했나**: `api/client.ts`의 따옴표를 일부러 바꾼 커밋(c222c7f)으로 `format:check`에서 ❌가 뜨는 것을 보고, Revert 커밋(ad10d56)으로 되돌려 다시 ✅를 확인했다. 그래서 이 PR 커밋에 test·Revert가 남아 있다.
- **dev에 병합될 때 또 도는 이유**: PR 검사는 PR 브랜치 기준이다. 병합된 결과(dev)도 깨지지 않았는지 한 번 더 본다.

## 한계·다음 이슈

- 백엔드 CI(`./gradlew check`)는 백엔드 기초 코드를 만들 때 같은 방식으로 추가한다.
- 배포(CD)는 AWS 인프라가 정해진 뒤 따로 한다.
