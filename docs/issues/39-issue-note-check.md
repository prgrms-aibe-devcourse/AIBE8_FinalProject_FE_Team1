# #39 PR에 이슈 정리가 없으면 CI 실패

- 이슈: #39 · 담당: 영서 · 작성일: 2026-12-04

## 한 줄 요약

dev 대상 PR에 이슈 정리(`docs/issues/<브랜치에서 type을 뺀 이름>.md`)가 없으면 `frontend check`가 실패해 병합할 수 없다. (BE #34와 같은 방식)

## 한 일

| 종류 | 내용 |
| --- | --- |
| 바뀐 것 | `.github/workflows/` — `frontend check` 맨 앞에 「이슈 정리 확인」 단계 |
| 바뀐 것 | `docs/issues/README.md`, `docs/CONVENTION.md` — CI가 검사한다고 적음 |

## 흐름

```
PR 올림 (브랜치 feat/12-terminal → dev)
 → frontend check 시작
 → 「이슈 정리 확인」: docs/issues/12-terminal.md 가 있나?
      ├ 없음 → ❌ 실패 "…md 파일이 없습니다" (npm ci·lint·build까지 가지 않음)
      └ 있음 → npm ci → lint → typecheck → build → format:check
 → 통과해야 병합 가능 (보호 규칙)
```

## 핵심 설정

### 「이슈 정리 확인」 단계

- 하는 일: PR 브랜치 이름에서 첫 `/`까지(type)를 지우고, 그 이름의 파일이 있는지 본다.
- 왜 `frontend check` 안에 넣었나: 이미 병합 필수 검사라서 보호 규칙을 따로 바꾸지 않아도 된다.
- 왜 `working-directory: .`: 이 job은 기본 폴더가 `frontend/`인데, `docs/`는 저장소 루트에 있다.

```bash
note="docs/issues/${GITHUB_HEAD_REF#*/}.md"   # feat/12-terminal → docs/issues/12-terminal.md
if [ ! -f "$note" ]; then echo "::error::..."; exit 1; fi
```

- `GITHUB_HEAD_REF`: GitHub이 넣어 주는 값. PR을 보낸 브랜치 이름.
- `${변수#*/}`: 앞에서부터 첫 `/`까지 지운다.

## 헷갈리기 쉬운 것

- **dev → main PR, push(병합 후)는 검사하지 않는다**: 배포 PR은 여러 이슈를 묶은 것이고, 병합 전에 PR에서 이미 확인했다.
- **브랜치 이름이 규칙과 다르면 실패한다**: `<type>/<이슈번호>-<기능명>`으로 만든다.

## 한계·다음 이슈

- 파일이 있는지만 본다. 내용이 양식대로인지는 리뷰에서 확인한다.
