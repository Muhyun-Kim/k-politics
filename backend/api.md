# API 명세

backend API는 이 문서를 따른다. 엔드포인트·파라미터·응답이 바뀌면 **이 문서를 먼저 수정한다.** 응답 타입의 실제 정의는 `src/api-types.ts`에 있다.

## 공통 규칙

| 항목 | 규칙 |
|---|---|
| 메서드 | GET/HEAD만. 그 밖의 메서드는 `405 {"error":"method_not_allowed"}` |
| 형식 | JSON (UTF-8). 필드명은 camelCase |
| 빈 값 | 값이 없으면 `null`. 필드를 빼지 않는다 |
| 날짜 | 시각은 ISO8601 (`updatedAt`), 날짜는 `YYYY-MM-DD` (`proposeDate`) |
| 에러 | `{"error": "<코드>"}` + HTTP 상태. 코드: `invalid_id`(400), `unauthorized`(401), `not_found`(404), `method_not_allowed`(405), `internal_error`(500) |
| 페이지네이션 | `page`(1부터, 최대 10000), `pageSize`(기본 50, 최대 100). 응답에 `items, page, pageSize, total` |
| 입력 제한 | 검색어 최대 50자. 범위를 벗어난 숫자는 범위 안으로 보정 |
| 캐시 | `Cache-Control: public, max-age=300, s-maxage=3600`. 알 수 없는 쿼리 파라미터는 무시하므로, 빌드 시 `_build` 파라미터로 캐시를 우회할 수 있다 |
| 인증 (N-08) | 모든 요청에 `Authorization: Bearer <BUILD_API_TOKEN>` 필요 (`/api/health` 포함). 없거나 틀리면 `401 {"error":"unauthorized"}`. 서버에 토큰이 설정되지 않았으면 모두 거부 |
| CORS | 없음 (브라우저에서 호출하지 않음) |
| 의원 ID | 국회 의원 코드 (`MONA_CD`). 형식 `^[A-Za-z0-9_-]{1,32}$` |

## 엔드포인트

### `GET /api/health`
헬스 체크 → `{"ok": true}`

### `GET /api/members`
의원 목록. 현직이 먼저 나오고, 같은 그룹 안에서는 이름순. 최대 500건.

| 파라미터 | 설명 |
|---|---|
| `q` | 이름 부분 일치 |
| `party` | 정당명 완전 일치 |

응답: `ListResponse<MemberSummary>`

### `GET /api/members/:id`
의원 상세 + 전과 기록 + 발의 건수.

- `checkedAt`: 마지막으로 끝까지 성공한 국회 데이터 수집 시각 (화면의 "수집일"). 성공한 수집이 없으면 `null`
- `updatedAt`: 이 의원 정보가 마지막으로 바뀐 시각

응답: `MemberDetail` / 없으면 404

### `GET /api/members/:id/bills`
의원별 발의 법안. 발의일 최신순.

| 파라미터 | 설명 |
|---|---|
| `role` | `lead`(대표발의) / `co`(공동발의). 생략하면 둘 다 |
| `page`, `pageSize` | 페이지네이션 |

응답: `PagedResponse<BillSummary>`

## 변경 이력

| 날짜 | 변경 |
|---|---|
| 2026-12-06 | 최초 작성. `MemberSummary.isCurrent` 추가 (전 의원 구분) |
| 2026-12-06 | 빌드 토큰 인증 추가, CORS 제거 (N-08) |
| 2026-12-08 | `MemberDetail.checkedAt` 추가. `updatedAt`은 "마지막 변경 시각"으로 의미가 바뀜 (N-09) |
