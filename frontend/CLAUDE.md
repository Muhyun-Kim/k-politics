# frontend/ — 작업 규칙 (AI용)

Astro 정적 사이트(SSG) → Cloudflare Pages. 빌드할 때 backend API를 호출해서 모든 페이지를 HTML로 미리 생성한다.

## 개발 순서 (반드시 이 순서로)

1. **요건 확인:** `../docs/requirements.md`에서 해당 요건 ID(F-xx)를 찾는다. 요건이 없거나 바뀌는 작업이면 멈추고 루트 CLAUDE.md의 "요건 변경" 절차를 따른다.
2. **디자인 규칙 확인:** [design.md](design.md)를 읽는다.
   - 기존 토큰·컴포넌트·패턴으로 만들 수 있으면 → 3으로
   - 새 색상·컴포넌트·페이지 패턴·문구 유형이 필요하면 → **design.md 수정안을 먼저 보여주고 확인받는다.** 확인 전에는 코드를 쓰지 않는다.
3. **데이터 확인:** 필요한 데이터가 `../backend/src/api-types.ts`에 있는지 확인한다 (backend의 다른 파일은 열지 않는다).
   - 없으면 범위를 "둘 다"로 바꾸고 backend부터 진행한다.
4. **구현:** design.md의 토큰(`--md-sys-*`, `--space-*`)과 컴포넌트 클래스만 사용한다. 색상 값·임의의 크기를 코드에 직접 쓰지 않는다. 기준 색을 바꿀 때는 `scripts/generate-theme.mjs`의 SEED를 고치고 `npm run theme` 후 대비를 다시 확인한다.
5. **검증:**
   - `npm run typecheck -w frontend`
   - `ALLOW_EMPTY_DATA=1 npm run build -w frontend` (데이터가 필요하면 backend dev를 띄운 뒤 빌드)
   - 빌드 결과에 인라인 `<script>`나 `<style>`이 없는지 확인 (CSP)
6. **마무리:** 요건 상태를 `[x]`로 바꾸고, design.md에 새로 생긴 패턴이 반영됐는지 확인한다.

## 구조

```
design.md           # ★ 디자인 규칙 (토큰·컴포넌트·문구·접근성). 코드보다 먼저 갱신
src/
  lib/api.ts          # backend 호출 (빌드 시점 전용)
  lib/format.ts       # 날짜 등 표시 형식
  layouts/Base.astro  # 공통 레이아웃 (헤더, 면책 문구 푸터)
  components/         # 재사용 컴포넌트 (design.md의 컴포넌트 목록과 일치시킨다)
  pages/
    index.astro           # F-01 의원 목록
    members/[id].astro    # F-02~F-05 의원 상세
    about.astro           # F-07 데이터 출처, F-08 정정 요청 안내
  styles/tokens.css   # M3 색 토큰 (자동 생성. 직접 수정 금지. 내용을 읽을 필요 없음)
  styles/global.css   # M3 글자·모양·간격 토큰 + 컴포넌트 스타일
scripts/generate-theme.mjs  # 기준 색 → tokens.css 생성 (`npm run theme`)
public/_headers       # Cloudflare Pages 보안 헤더 (CSP 등)
```

## 규칙

- **정적 생성만:** `output: "static"`을 유지한다. 서버 렌더링을 쓰려면 ADR이 필요하다.
- **브라우저에서 API를 호출하지 않는다.** 데이터는 빌드할 때 `src/lib/api.ts`로만 가져온다 (비용 방어의 핵심).
- **타입:** API 응답 타입을 새로 정의하지 않고 `@k-politics/backend/api-types`에서 `import type`으로만 가져온다.
- **CSP:** 인라인 스크립트·스타일 금지 (`is:inline`, `style=""` 금지). 외부 리소스(폰트, 이미지 도메인)를 추가하면 `public/_headers`의 CSP도 같이 고친다.
- **같은 패턴이 두 번 나오면** `src/components/`로 분리하고 design.md 컴포넌트 목록에 추가한다.

## 환경변수 (빌드 시점)

| 변수 | 설명 | 기본값 |
|---|---|---|
| `API_BASE` | backend URL | `http://127.0.0.1:8787` |
| `BUILD_API_TOKEN` | backend 빌드 전용 토큰. `backend/.dev.vars`와 같은 값 (로컬은 `frontend/.env`, 운영은 Pages 환경변수). **`PUBLIC_` 접두사를 붙이지 않는다** (붙이면 브라우저 번들에 노출됨) | — |
| `ALLOW_EMPTY_DATA` | `1`이면 API 연결 실패 시 빈 데이터로 빌드 (로컬 확인용. **운영 금지**) | — |
