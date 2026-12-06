# k-politics

국회의원별 입법 활동(발의 법안·표결)과 전과 등 **공식 공개 정보**를 쉽게 조회하는 읽기 전용 웹 서비스.

> **⚠️ 언어 규칙 (최우선): 사용자에게 보내는 모든 답변은 반드시 한국어로 작성한다.**
> 긴 작업 후의 결과 보고, 표, 커밋 계획, 질문, 중간 진행 메시지도 예외 없이 한국어로 쓴다. 영어로 쓰지 않는다.
> 코드·명령어·파일 경로·식별자·커밋 타입(`feat:` 등)만 원래 표기를 유지한다.

---

## 0. 작업 시작 전 반드시: 범위와 유형 판단

**파일을 읽기 전에** 요청을 분류하고, 첫 응답의 첫 줄에 아래 형식으로 선언한다.

```
[범위] frontend | backend | 둘 다 | docs  ·  [유형] 요건 변경 | 디자인 변경 | 버그 수정 | 리팩터링 | 데이터 수집 | 질문
```

### 범위 판단표

| 요청에 이런 내용이 있으면 | 범위 | 읽을 CLAUDE.md |
|---|---|---|
| 화면, 페이지, UI, 디자인, 스타일, 문구, 레이아웃, 접근성 | **frontend** | `frontend/CLAUDE.md` |
| API, DB, 스키마, 쿼리, 수집, 배치, 캐시, 성능(서버) | **backend** | `backend/CLAUDE.md` |
| 새 데이터를 화면에 표시, API 응답 형태 변경, 새 기능 전체 | **둘 다** | backend → frontend 순서 |
| 요건, 정책, 데이터 출처 조사, 설계 결정 | **docs** | `docs/CLAUDE.md` |
| 배포, CI, 인프라 | 루트 + `docs/architecture.md` | — |

애매하면 **좁은 범위로 시작**하고, 필요해지는 시점에 범위를 넓힌다고 선언한다.

### 토큰 절약 규칙

- **선언한 범위 밖의 디렉토리는 읽지 않는다.** frontend 작업에서 backend 내부(routes, repositories, schema)를 열지 않는다. 필요한 것은 계약 파일 `backend/src/api-types.ts` 하나뿐이다.
- 파일 전체를 읽기 전에 `grep`으로 위치를 찾고, 필요한 범위만 읽는다.
- 읽지 않는 파일: `node_modules/`, `package-lock.json`, `backend/drizzle/meta/`, `backend/.batch/`, `backend/worker-configuration.d.ts`, `dist/`, `.astro/`, `.wrangler/`
- 검증은 **범위에 해당하는 워크스페이스만** 한다 (`npm run typecheck -w frontend` 등). 전체 검증은 "둘 다"일 때만 한다.

---

## 1. 유형별 진행 순서

| 유형 | 순서 | 사용자 확인 |
|---|---|---|
| **요건 변경** (기능 추가·변경·삭제) | ① `docs/requirements.md` 수정안 작성 → ② **사용자 확인** → ③ 각 디렉토리 CLAUDE.md의 개발 순서대로 구현 → ④ 요건 상태 `[x]` 체크 | **필수** (구현 전) |
| **디자인 변경** | ① `frontend/design.md` 수정안 작성 → ② **사용자 확인** → ③ 구현 | **필수** (구현 전) |
| **버그 수정** | ① 원인 파악 → ② 수정 → ③ 검증. 문서에 적힌 동작과 달라지면 문서도 수정 | 불필요 |
| **리팩터링** | 동작 변경 없이 수정 → 검증. 동작이 바뀌면 "요건 변경"으로 다시 분류 | 불필요 |
| **데이터 수집** | ① `docs/data-sources.md` 확인·갱신 → ② batch 수정 → ③ `--from-cache`로 검증 | 수집 대상이 늘어나면 필수 |

- **"사용자 확인"이 필수인 단계에서는 코드를 쓰지 않고 멈춘다.** 수정안은 diff나 요약으로 보여준다.
- 작업 중 요건에 없는 판단이 필요해지면 (예: 무엇을 화면에 표시할지, 어떤 데이터를 제외할지) 임의로 정하지 말고 그 시점에 묻는다.
- 되돌리기 어려운 설계 결정은 `docs/decisions/`에 ADR을 추가한다.

---

## 2. 모든 작업에 적용되는 원칙

1. **비용 상한 = 무료 플랜.** 한도를 넘으면 과금이 아니라 에러가 나는 구성을 유지한다. 유료 플랜·유료 리소스·외부 유료 서비스가 필요하면 구현 전에 확인한다.
2. **사실만 표시.** 공식 출처 데이터만 쓰고 출처와 수집일을 표시한다. 평가·논평 문구를 만들지 않는다. "데이터 없음"을 "사실 없음"으로 표현하지 않는다 ("전과 없음" ✗ → "수집된 기록이 없습니다" ○). 상세: `docs/content-policy.md`
3. **읽기 전용 서비스.** 쓰기 API·관리자 화면·로그인·댓글을 추가하지 않는다 (요건 변경으로만 가능).
4. **비밀정보 커밋 금지.** 공개 저장소(MIT)다. API 키는 `backend/.env`(로컬), GitHub Secrets(CI)에만 둔다. 워크플로에 `pull_request_target` 트리거를 쓰지 않는다 (외부 PR에 Secrets가 노출됨).
5. **답변은 반드시 한국어로.** 맨 위의 언어 규칙을 따른다.

---

## 3. 디렉토리

| 경로 | 내용 | 개발 순서·규칙 |
|---|---|---|
| `docs/` | 요건·아키텍처·데이터 출처·표시 원칙·ADR | [docs/CLAUDE.md](docs/CLAUDE.md) |
| `frontend/` | Astro 정적 사이트 → Cloudflare Pages. 디자인 규칙 `frontend/design.md` | [frontend/CLAUDE.md](frontend/CLAUDE.md) |
| `backend/` | Workers(Hono) API + D1(Drizzle) + 수집 배치. API 명세 `backend/api.md` | [backend/CLAUDE.md](backend/CLAUDE.md) |
| `.github/workflows/` | 매일 수집 배치 (GitHub Actions 제약상 루트에 위치) | — |

**프론트·백엔드 계약:** API 응답 타입은 `backend/src/api-types.ts`에만 정의한다. frontend는 `@k-politics/backend/api-types`로 타입만 import 한다.

## 4. 명령어 (루트에서 실행)

```bash
nvm use 22                  # Node 22.23.4 이상 필요
npm install
npm run dev:backend         # API  http://127.0.0.1:8787
npm run dev:frontend        # 사이트 http://localhost:4321
npm run typecheck           # 전체 타입 검사 (범위가 "둘 다"일 때)
```
