# 디자인 규칙

frontend 코드는 이 문서를 따른다. 기준은 **Material Design 3 (M3)**이다. 새로운 토큰·컴포넌트·패턴이 필요하면 **이 문서를 먼저 수정하고 확인받은 뒤** 코드를 쓴다.

## 1. 원칙

### 1-1. 서비스 원칙 (최우선)
**M3 규칙과 아래 원칙이 부딪히면 아래 원칙을 따른다.**

1. **중립:** 모든 의원·정당을 같은 형식, 같은 색, 같은 크기로 보여준다. 정당 고유색을 쓰지 않는다. 강조색(`primary`)은 링크, 포커스, 선택 상태 같은 **조작 요소에만** 쓰고, 특정 의원·정당·데이터를 강조하는 데 쓰지 않는다.
2. **사실 중심:** 경고색, 아이콘, 배지로 정보에 가치 판단을 덧붙이지 않는다. 전과 기록도 다른 섹션과 같은 스타일로 보여준다. `error` 색은 시스템 오류 표시에만 쓴다.
3. **출처가 보이게:** 모든 데이터 블록 바로 아래에 출처와 수집일을 둔다 (SourceNote).
4. **가볍게:** 컴포넌트 라이브러리와 웹폰트를 쓰지 않는다. M3는 **CSS로만** 구현하고, 클라이언트 JS는 필터처럼 꼭 필요한 곳에만 쓴다.

### 1-2. M3 적용 범위
| M3 요소 | 적용 |
|---|---|
| 색상 역할, 글자 크기, 모서리, 간격, 상태 표시, 반응형, 움직임 | 적용 |
| 동적 색상 (사용자 배경화면 기반) | 적용 안 함. 고정 색 체계 사용 |
| Roboto 글꼴 | 적용 안 함. 시스템 한글 글꼴 + M3 글자 크기 체계 |
| Material Web 등 컴포넌트 라이브러리 | 적용 안 함 (JS 증가, CSP 충돌, 유지보수 모드) |

## 2. 색상

- **기준 색:** `#5f6f81` (채도가 낮은 회청색), 체계 `SchemeNeutral`
- **생성:** `npm run theme -w frontend` → `src/styles/tokens.css` (자동 생성, 직접 수정 금지). 색 값을 직접 고르지 않는다.
- **테마:** 밝은 테마와 어두운 테마. 기기 설정(`prefers-color-scheme`)에 따라 자동 전환
- **사용:** 페이지·컴포넌트에서는 `var(--md-sys-color-*)`만 쓴다. 16진수 색 값을 쓰지 않는다.

| 역할 | 용도 |
|---|---|
| `surface` / `on-surface` | 페이지 배경 / 본문 글자 |
| `on-surface-variant` | 보조 글자 (출처, 수집일, 부가 설명) |
| `surface-container-low` | 카드, 표 머리글 배경 |
| `surface-container` | 상단 바, 검색창 배경 |
| `outline` / `outline-variant` | 입력·칩 테두리 / 구분선, 카드 테두리 |
| `primary` | 링크, 포커스 표시, 선택된 칩의 표시 |
| `secondary-container` / `on-secondary-container` | 선택된 필터 칩 배경 / 글자 |

대비 (2026-12-06 확인): 본문 16.3:1, 보조 글자 8.9:1, 링크 6.2:1 (밝은 테마). 어두운 테마도 모두 10:1 이상.

## 3. 글자

- **글꼴:** `system-ui, -apple-system, "Apple SD Gothic Neo", "Noto Sans KR", sans-serif`
- **크기:** M3 글자 체계만 쓴다 (크기/줄 높이, px). 정해진 크기 외에는 쓰지 않는다.

| 토큰 | 크기 | 굵기 | 용도 |
|---|---|---|---|
| Headline Medium | 28/36 | 400 | 페이지 제목 (h1) |
| Title Large | 22/28 | 400 | 섹션 제목 (h2), 상단 바 제목 |
| Title Medium | 16/24 | 500 | 카드 제목 (의원 이름) |
| Body Large | 16/24 | 400 | 본문 |
| Body Medium | 14/20 | 400 | 보조 글자, 표 본문 |
| Label Large | 14/20 | 500 | 칩, 내비게이션, 표 머리글 |

CSS 변수: `--md-sys-typescale-<토큰>-size`, `-line-height`, `-weight`

## 4. 모양·간격·높이감

- **모서리:** `--md-sys-shape-corner-*` = none 0 / extra-small 4 / small 8 / medium 12 / large 16 / extra-large 28 / full 9999 (px)
  - 카드 medium(12), 표 묶음 medium(12), 검색창·칩 full
- **간격:** 4px 단위만 쓴다 (4, 8, 12, 16, 24, 32, 48). CSS 변수 `--space-1`(4) ~ `--space-12`(48)
- **높이감:** 그림자 대신 **배경 톤 차이**(surface → surface-container-*)로 층을 구분한다. 그림자는 쓰지 않는다.

## 5. 상태 표시 (State layer)

| 상태 | 표시 |
|---|---|
| 마우스 올림 (hover) | 글자색 8% 덧칠 |
| 누름 (pressed) | 글자색 10% 덧칠 |
| 키보드 포커스 | `primary` 색 3px 테두리, 2px 간격 (`:focus-visible`). **항상 보이게** 한다 |

덧칠은 `color-mix(in srgb, <글자색> <비율>, transparent)`로 구현한다.

## 6. 반응형 레이아웃

| 화면 구간 (M3 window size class) | 폭 | 좌우 여백 | 의원 카드 열 수 |
|---|---|---|---|
| Compact (휴대폰) | 600px 미만 | 16px | 1 |
| Medium (태블릿) | 600–839px | 24px | 2 |
| Expanded (데스크톱) | 840–1199px | 24px | 3 |
| Large 이상 | 1200px 이상 | 24px | 4 |

- 본문 최대 폭 1040px, 가운데 정렬
- 표는 좁은 화면에서 가로 스크롤 영역 안에 둔다 (페이지 전체가 가로로 넘치지 않게)

## 7. 컴포넌트

| 컴포넌트 | M3 대응 | 구현 | 규칙 |
|---|---|---|---|
| 상단 바 | Top app bar (small) | `.top-app-bar` (Base.astro) | 높이 64px, `surface-container`, 제목 Title Large |
| 의원 카드 | Card (outlined) | `.card` (index.astro) | 이름 Title Medium + `정당 · 지역구` Body Medium. 사진·정당색 없음. 카드 전체가 링크, 상태 표시 적용 |
| 검색창 | Search bar | `.search-field` (index.astro) | 높이 56px, 모서리 full, `surface-container-high`, `<label>` 필수 |
| 정당 필터 | Filter chip | `.chip` (index.astro) | 높이 32px, 터치 영역 48px. 한 번에 하나 선택 ("전체" 포함). 선택 시 `secondary-container` + `aria-pressed="true"`. **모든 정당 칩은 같은 스타일**, 가나다순 |
| 프로필 목록 | List | `dl.profile` | 항목명 Label Large(`on-surface-variant`) + 값 Body Large. 값이 없으면 `-` |
| 데이터 표 | (M3에 없음, M3 토큰으로 스타일) | `.table-wrap > table` | 머리글 Label Large + `surface-container-low`, 행 구분선 `outline-variant`, `th scope="col"` 필수, 값이 없으면 `-` |
| 출처 표기 | Supporting text | `.supporting-text` | Body Medium + `on-surface-variant`. `출처: <링크> · 수집일 YYYY. M. D.` |
| 안내 문구 | Supporting text | `.supporting-text` | 페이지 상단 보충 설명 (예: 전 의원 안내) |

> 같은 패턴이 두 번 넘게 반복되면 `src/components/*.astro`로 분리하고 이 표의 "구현"을 고친다. (후보: SourceNote, 데이터 표)

## 8. 터치 영역과 움직임

- **터치 영역:** 버튼, 칩, 내비게이션 링크, 입력은 최소 48×48px. 문장 안의 링크는 예외
- **움직임:** 상태 표시 전환만 쓴다. 150ms, 곡선 `cubic-bezier(0.2, 0, 0, 1)` (M3 standard). `prefers-reduced-motion: reduce`이면 전환 없음

## 9. 문구 규칙

| 상황 | 쓰는 문구 | 쓰지 않는 문구 |
|---|---|---|
| 데이터가 없을 때 | 수집된 기록이 없습니다. | 없음, 해당 없음, 깨끗함 |
| 전 의원 | 제22대 국회 임기 중 퇴직한 전 의원입니다. | 사퇴, 낙마, 상실 등 사유를 추정하는 표현 |
| 법안 처리 상태 | API 원문 그대로 (예: 원안가결, 수정가결, 철회) | 통과/실패/성공 같은 요약 |
| 처리 결과 값이 없을 때 | 계류 중 | -, 미처리, 방치 |
| 대안반영폐기 | 대안반영폐기 + 보조 설명 "내용이 위원회 대안에 반영됨" | 폐기만 표시 |
| 수정안반영폐기 | 수정안반영폐기 + 보조 설명 "내용이 수정안에 반영됨" | 폐기만 표시 |
| 건수 | `대표발의 법안 (89건)` | 순위, 많다/적다 같은 비교 표현 |

- 처리 상태의 보조 설명은 상태 바로 아래에 `.supporting-text.block`으로 둔다. **모든 상태를 같은 색으로** 보여주고, 상태별로 색(가결 초록, 폐기 빨강 등)을 구분하지 않는다. 상태 문구 변환은 `formatBillStatus()` 한 곳에서만 한다.
- 형용사로 평가하지 않는다. 숫자와 원문만 보여준다.
- 날짜는 `formatDate()`로 한국 형식(KST)으로 표시한다.

## 10. 접근성 (WCAG AA)

- 글자 대비 4.5:1 이상 (토큰만 쓰면 만족한다. 토큰을 다시 생성하면 대비를 다시 확인한다)
- 키보드로 모든 링크와 입력에 접근할 수 있고, 포커스가 항상 보여야 한다
- 링크는 색만으로 구분하지 않고 밑줄을 함께 쓴다 (카드처럼 전체가 링크인 경우 제외)
- 이미지에는 `alt`, 입력에는 `<label>`, 토글 버튼에는 `aria-pressed`

## 11. 아직 정하지 않은 것

- [ ] 공동발의가 많을 때 목록 표시 방식 (접기 / 페이지 분할) — 최대 약 1,400건
- [ ] 의원 사진 표시 여부 (표시하려면 CSP `img-src`에 국회 도메인 추가 필요)
