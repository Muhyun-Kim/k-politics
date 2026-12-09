# backend/ — 작업 규칙 (AI용)

Cloudflare Workers + Hono API, D1(SQLite) + Drizzle ORM, 공공 API 수집 배치.

## 개발 순서 — API·DB 작업 (반드시 이 순서로)

1. **요건 확인:** `../docs/requirements.md`에서 해당 요건 ID를 찾는다. 요건이 없거나 바뀌면 멈추고 루트 CLAUDE.md의 "요건 변경" 절차를 따른다.
2. **API 명세:** [api.md](api.md)를 확인한다. 엔드포인트·파라미터·응답이 바뀌면 **api.md를 먼저 고친다.** 요건 변경이면 사용자 확인을 받는다.
3. **계약 타입:** `src/api-types.ts`에 응답 타입을 정의·수정한다.
4. **스키마** (DB 변경이 있을 때만): `src/db/schema.ts` 수정 → `npm run db:generate -- --name <설명>` → 생성된 SQL 검토 → `npm run db:migrate:local`
5. **repository:** `src/repositories/`에 쿼리를 작성한다. 반환 타입은 api-types의 타입으로 지정한다.
6. **route:** `src/routes/`에서 입력 검증(`lib/params.ts`) → repository 호출 → JSON 응답.
7. **검증:** `npm run typecheck -w backend` → `npm run dev`로 띄워서 `curl`로 정상, 잘못된 입력, 404를 확인한다.
8. **마무리:** 응답 타입이 바뀌었으면 frontend 타입 검사도 실행한다 (`npm run typecheck -w frontend`). 요건 상태를 `[x]`로 바꾼다.

## 개발 순서 — 수집 배치 작업

1. **데이터 출처:** `../docs/data-sources.md`를 확인한다. 새 API나 필드를 쓰면 먼저 실제 응답을 확인하고 문서에 기록한다 (확인 날짜 포함).
2. **배치 수정:** `batch/ingest-assembly.ts`
3. **검증:** `npm run batch:assembly -- --from-cache --local`로 API를 다시 호출하지 않고 SQL을 만든다 → `npm run batch:apply:local` → 결과 로그의 `unknown_codes`가 0인지, 건수가 맞는지 확인한다.
4. **쓰기 한도 확인 (N-09):** 로그의 `writes`(예상 쓰기 행 수)가 `MAX_WRITES` 이하인지, 적용 후 **같은 명령을 한 번 더 실행하면 `writes=0`** 인지 확인한다. 배치는 D1의 `content_hash`와 비교해 바뀐 행만 쓴다. 해시에 넣는 값을 바꾸면 다음 실행 때 전체가 다시 써지므로 (여러 날에 나뉨) 사용자에게 먼저 알린다.

## 구조

```
api.md                # ★ API 명세 (엔드포인트·파라미터·응답·에러). 코드보다 먼저 갱신
src/
  index.ts            # 진입점: 미들웨어(CORS, 캐시, 에러) + 라우트 연결
  api-types.ts        # ★ 응답 타입 (frontend와의 계약). 순수 타입만
  routes/             # HTTP 계층: 입력 검증 → repository → JSON
  repositories/       # DB 접근 계층: Drizzle 쿼리는 여기에만
  db/schema.ts        # Drizzle 스키마 (테이블 정의의 단일 출처)
  db/client.ts        # D1 → Drizzle
  lib/params.ts       # 입력 정규화 (길이·범위 제한)
drizzle/              # 생성된 마이그레이션 SQL (직접 수정 금지, meta/는 읽지 않음)
batch/                # Node.js 수집 배치 (Workers 런타임 아님)
seed/dev-seed.sql     # 로컬용 가상 데이터 (실존 인물 금지)
```

## 규칙

- **GET만 허용.** 데이터 변경은 batch만 한다.
- **빌드 전용 API (N-08):** 모든 `/api/*`는 `lib/auth.ts`의 토큰 인증을 거친다. 인증을 우회하는 라우트나 CORS를 추가하지 않는다. 로컬 토큰은 `.dev.vars` (`.dev.vars.example` 참고).
- **계층 분리:** routes에서 Drizzle·D1을 직접 쓰지 않는다 (DB를 Postgres로 옮길 때 `db/`, `repositories/`만 바꾸기 위해).
- **비용 방어:** 사용자 입력은 `lib/params.ts`로 제한하고, 모든 목록 쿼리에 `limit`을 건다. 새 GET 라우트도 `/api/*` 캐시를 거치게 한다.
- **Workers 제약:** 요청당 CPU 10ms (무료). Node 전용 패키지는 `src/`에서 쓰지 않는다 (batch에서는 가능).
- **members.is_current:** 현직=1, 해당 대수 전 의원(ALLNAMEMBER로 보완)=0. 발의자 FK가 끊기지 않도록 전 의원도 반드시 저장한다.
- **seed:** 실존 인물의 이름이나 전과를 넣지 않는다.

## 명령어 (루트에서 `-w backend`를 붙이거나 backend/에서 실행)

```bash
npm run dev                 # wrangler dev (로컬 D1) :8787
npm run typecheck           # src + batch
npm run db:generate         # 스키마 → 마이그레이션 SQL
npm run db:migrate:local    # 로컬 D1 마이그레이션
npm run db:seed:local       # 로컬 D1 가상 데이터
npm run batch:assembly -- --local        # 수집 → 로컬 D1과 비교 → .batch/assembly.sql (약 4분, 원본은 .batch/raw/)
npm run batch:assembly -- --from-cache --local   # API 호출 없이 SQL만 다시 생성
# CI는 --remote (운영 D1과 비교)
npm run batch:apply:local   # 생성된 SQL을 로컬 D1에 반영
npm run cf-typegen          # wrangler.jsonc → worker-configuration.d.ts
```
