# #163 main에 병합되면 프론트 자동 배포

- 이슈: #163 · 담당: 영서 · 작성일: 2026-12-18

## 한 줄 요약

dev → main PR을 병합하면 GitHub Actions가 화면을 빌드해 프론트 서버(nginx)에 올린다.

## 한 일

| 종류 | 내용 |
| --- | --- |
| 새 workflow | `.github/workflows/frontend-deploy.yml` — main push 때 빌드 → `dist`를 서버로 rsync |
| Secrets | `FRONTEND_HOST`(프론트 탄력적 IP), `SSH_PRIVATE_KEY`(서버 접속 키) |

## 흐름

```
사람: dev → main PR 병합
 → Frontend Deploy (GitHub Actions)
 → npm ci → npm run build       (VITE_API_BASE_URL 빈 값 = 같은 도메인의 /api)
 → rsync dist/ → 서버 /var/www/teum/   (SSH 실패하면 배포 실패로 표시)
 → 화면: https://teum.it.kr 새로고침하면 새 화면
```

## 핵심

- dev 병합은 배포하지 않는다. 배포는 **dev → main PR 병합**으로만 한다 (main은 승인 1명)
- 검사(lint·typecheck·format)는 main PR의 `frontend check`가 이미 하므로 배포에서는 빌드만 한다
- `rsync --delete`: 서버에만 남은 예전 파일을 지워 예전 assets가 쌓이지 않게 한다
- `concurrency`: 앞 배포가 끝날 때까지 기다린다. 중간에 멈추면 파일이 반쯤 바뀐 채로 남기 때문

## 한계·다음 이슈

- 프론트 보안 그룹 SSH 22를 GitHub Actions가 들어올 수 있게 열어야 한다 (키 파일로만 접속)
- actions `@v4`가 Node 20 지원 종료 경고를 낸다. CI와 함께 나중에 올린다
