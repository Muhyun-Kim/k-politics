# 아키텍처

## 구성도

```
                ┌──────────────── GitHub Actions (매일 03:00 KST) ───────────────┐
                │ backend/batch: 열린국회정보 API 수집 → SQL 생성 → D1에 반영      │
                │                → Pages 배포 훅 호출 (정적 페이지 재생성)          │
                └───────────────────────────────┬────────────────────────────────┘
                                                ▼
 사용자 ──▶ Cloudflare CDN ──▶ Pages (frontend, 정적 HTML)       ◀─ 빌드 시 API 호출
                         └──▶ Workers (backend, Hono API) ──▶ D1 (SQLite)
```

- **frontend**: Astro로 빌드할 때 API에서 데이터를 받아 의원별 HTML을 미리 생성한다. 실행 중에는 API를 거의 호출하지 않는다.
- **backend**: 검색·필터 등 동적 조회용 API와 빌드용 API를 제공한다. GET만 있다.
- **batch**: 공공 API → D1. DB는 언제든 다시 만들 수 있는 캐시로 취급한다 (원본은 공공 API). 운영 D1의 지문을 읽어 비교하고 바뀐 행만 쓴다 (N-09).

## 비용 방어 장치 (N-01, N-02)

| 계층 | 장치 |
|---|---|
| 정적 페이지 | Pages 정적 자산: 무료 플랜에서 요청·트래픽 무제한 |
| API | Workers 무료 플랜: 하루 10만 요청. 넘으면 과금이 아니라 에러 |
| API 캐시 | `hono/cache`로 Workers Cache API에 응답 캐시 → 같은 요청은 D1까지 가지 않음 |
| 캐시와 재빌드 | frontend 빌드는 `_build` 파라미터를 붙여 캐시를 우회한다 (배치 직후 옛 데이터로 빌드되는 것을 방지) |
| 접근 제한 (N-08) | 모든 `/api/*` 요청에 빌드 토큰 필요 (Workers Secret `BUILD_API_TOKEN` ↔ Pages 빌드 환경변수). 토큰 확인을 캐시보다 먼저 해서 인증되지 않은 요청은 캐시·DB에 닿지 않음. 브라우저에서 호출하지 않으므로 CORS는 두지 않음 |
| 입력 제한 | 검색어 길이·페이지 크기 상한 → 비싼 쿼리 차단 |
| DB | D1 무료 한도(읽기 하루 500만 행, 쓰기 하루 10만 행). 넘으면 에러 |
| 쓰기 (N-09) | 배치는 운영 D1에 저장된 내용 지문(`content_hash`, 법안은 발의자 지문 `proposers_hash`도)과 비교해 **바뀐 행만** 쓴다. 한 번 실행에 쓰는 양은 `MAX_WRITES`(예상 9만 행) 이하로 제한하고, 남은 것은 다음 실행이 이어서 처리한다 ([ADR 0003](decisions/0003-diff-ingest.md)) |
| 엣지 | Cloudflare WAF Rate Limiting 규칙 1개 (무료): `/api/*`에 IP당 요청 수 제한 (대시보드에서 설정) |

> ⚠️ Workers 유료 플랜($5/월)으로 바꾸면 한도 초과분이 과금된다. 바꾸기 전에 ADR을 쓰고 사용량 알림을 설정한다.

## 환경

| 환경 | frontend | backend | DB |
|---|---|---|---|
| local | `astro dev` :4321 | `wrangler dev` :8787 | D1 local (`.wrangler/`) |
| production | Cloudflare Pages (Git 연동, root=`frontend`) | `wrangler deploy` | D1 remote |

## 배포 절차 (초기 1회)

1. `npx wrangler d1 create k-politics` → 출력된 `database_id`를 `backend/wrangler.jsonc`에 기입
2. `npm run db:migrate:remote -w backend`
3. 빌드 토큰 생성 (예: `openssl rand -hex 32`) → `npx wrangler secret put BUILD_API_TOKEN` (backend/에서)
4. `npm run deploy -w backend` → Workers 커스텀 도메인 연결 (예: `api.<domain>`)
5. Cloudflare Pages 프로젝트 생성: Git 연동, root=`frontend`, build=`npm run build`, output=`dist`, 환경변수 `API_BASE`, `BUILD_API_TOKEN`(3과 같은 값, 암호화 설정)
6. Pages 배포 훅 URL을 만들어 GitHub Secret `PAGES_DEPLOY_HOOK`에 등록
7. GitHub Secrets: `ASSEMBLY_API_KEY`, `CLOUDFLARE_API_TOKEN`(D1 편집 권한만), `CLOUDFLARE_ACCOUNT_ID`
8. WAF Rate Limiting 규칙 설정, 모든 계정 2단계 인증 확인
9. (선택) Cloudflare Access 서비스 토큰으로 API 앞단을 막으면, 토큰 없는 요청이 Worker에 도달하지 않아 무료 한도(하루 10만 요청)도 소모되지 않는다

## DB 확장 경로 (N-07)

D1 한도를 넘는 규모가 되면 Neon/Supabase(Postgres)와 Hyperdrive 조합으로 옮긴다. Drizzle을 쓰므로 바꿀 곳은 `backend/src/db/`와 `backend/src/repositories/`뿐이다. 옮길 때 ADR을 작성한다.
