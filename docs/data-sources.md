# 데이터 출처

## 1. 열린국회정보 Open API

- 사이트: https://open.assembly.go.kr
- 인증: API 키 (국회 통합회원 가입 → 마이페이지 [인증키발급], 무료) → `ASSEMBLY_API_KEY`
- **키가 없을 때**: 서비스별로 5건만 응답하고 페이지 지정도 무시된다 (2026-12-06 확인). 배치는 키가 없으면 로컬 확인용 샘플 모드로 동작하고, CI에서는 실패 처리한다.
- 호출 형식: `https://open.assembly.go.kr/portal/openapi/{서비스ID}?KEY=...&Type=json&pIndex=1&pSize=100`

| 용도 | 서비스 ID | 주요 필드 | 상태 |
|---|---|---|---|
| 국회의원 인적사항 (현직, 299명) | `nwvrqwxyaytdsfvhu` | `MONA_CD`(의원 코드), `HG_NM`, `HJ_NM`, `POLY_NM`, `ORIG_NM`, `CMITS`, `REELE_GBN_NM`, `UNITS` (그 밖에 `TEL_NO`, `E_MAIL`, `MEM_TITLE`(약력) 등) | ✅ 2026-12-06 확인 |
| 의원 발의 법률안 | `nzmimeepazxkubdpn` | `BILL_ID`, `BILL_NO`, `BILL_NAME`, `COMMITTEE`, `PROPOSE_DT`, `PROC_RESULT`, `DETAIL_LINK`, `RST_MONA_CD`(대표발의 코드), `PUBL_MONA_CD`(공동발의 코드, 쉼표 구분), `RST_PROPOSER`, `PUBL_PROPOSER` (요청 파라미터 `AGE` 필수, 제22대 21,569건) | ✅ 2026-12-06 확인 |
| 역대 국회의원 (3,296명) | `ALLNAMEMBER` | `NAAS_CD`(= `MONA_CD`와 같은 코드 체계), `NAAS_NM`, `NAAS_CH_NM`, `PLPT_NM`, `ELECD_NM`, `BLNG_CMIT_NM`, `RLCT_DIV_NM`, `GTELT_ERACO`(당선 대수), `NAAS_PIC`(사진 URL). 여러 대수에 걸친 의원은 정당·지역구가 `A/B`처럼 대수별로 나열됨 | ✅ 2026-12-06 확인 |
| 본회의 표결 정보 | ⚠️ 미정 | 의원별 찬반 | ⚠️ 확인 필요 |

> 서비스 ID와 필드명은 API 키를 발급받은 뒤 실제 응답으로 확인하고, 확인 날짜를 이 표에 기록한다.

### 알려진 이슈

- **발의자-의원 연결**: `RST_MONA_CD`와 `PUBL_MONA_CD`의 의원 코드로 연결한다 (동명이인 문제 없음). 코드가 비어 있을 때만 이름으로 보조 연결한다.
- **공동대표발의**: `RST_MONA_CD`와 `RST_PROPOSER`에 여러 명이 쉼표로 구분되어 들어올 수 있다 (예: 3명 공동대표발의). 모두 `lead`로 저장한다.
- **전 의원**: 인적사항 API는 현직만 제공한다. 임기 중 퇴직한 의원(제22대 22명, 2026-12-06 기준)은 `ALLNAMEMBER`에서 `GTELT_ERACO`에 "제22대"가 있는 사람으로 보완하고 `is_current=0`으로 저장한다. 퇴직 사유는 API에 없으므로 표시하지 않는다.
- 그래도 연결되지 않는 코드는 FK 위반을 막기 위해 건너뛰고 `unknown_codes`로 집계한다 (2026-12-06 기준 0건).
- 최근 발의된 법안은 `COMMITTEE`, `PROC_RESULT`가 null일 수 있다 (아직 회부·처리 전).

## 2. 중앙선거관리위원회 — 후보자 전과 기록

- 선거통계시스템: https://info.nec.go.kr (후보자 등록 시 제출된 전과 기록 공개)
- 공공데이터포털에 선관위 후보자 정보 API가 있지만, 전과의 **세부 내용**은 PDF나 이미지로만 공개되는 것으로 보인다 → ⚠️ 확인 필요
- 수집 방침 (안):
  1. 의원 약 300명이므로 처음에는 **수작업 입력과 이중 검수**로 정확도를 우선한다
  2. 입력 레코드마다 원문 URL과 확인 일시(`source_checked_at`)를 저장한다
  3. 자동화(OCR)는 정확도를 검증한 뒤에 도입한다

## 3. 수집 주기

| 데이터 | 주기 | 방식 |
|---|---|---|
| 의원 인적사항 | 매일 | GitHub Actions → `backend/batch/ingest-assembly.ts` |
| 발의 법안 | 매일 | 같은 배치 |
| 표결 | 매일 | (예정) |
| 전과 기록 | 선거 후 1회 + 정정 요청 시 | 수작업 |
