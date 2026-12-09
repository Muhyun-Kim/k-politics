/**
 * API 응답 타입 — frontend와의 계약.
 * frontend는 `@k-politics/backend/api-types`로 이 파일을 type import 한다.
 * 순수 타입만 둔다 (런타임 코드, Workers 전용 타입 import 금지).
 */

export type BillRole = "lead" | "co";

export interface MemberSummary {
  id: string;
  name: string;
  party: string | null;
  district: string | null;
  electedCount: string | null;
  /** 현직 여부. false = 해당 대수 임기 중 의원직을 그만둔 전 의원 (사유는 데이터에 없으므로 표시하지 않음) */
  isCurrent: boolean;
}

export interface CriminalRecord {
  electionName: string;
  offense: string;
  sentence: string | null;
  decidedOn: string | null;
  sourceUrl: string;
  sourceCheckedAt: string;
}

export interface MemberDetail extends MemberSummary {
  nameHanja: string | null;
  committee: string | null;
  units: string | null;
  photoUrl: string | null;
  sourceUrl: string | null;
  /** 이 의원 정보가 마지막으로 바뀐 시각 */
  updatedAt: string;
  /** 마지막으로 끝까지 성공한 국회 데이터 수집 시각 (화면의 "수집일"). 없으면 null */
  checkedAt: string | null;
  billCounts: Record<BillRole, number>;
  criminalRecords: CriminalRecord[];
}

export interface BillSummary {
  id: string;
  billNo: string | null;
  title: string;
  proposeDate: string | null;
  committee: string | null;
  status: string | null;
  detailUrl: string | null;
  role: BillRole;
}

export interface ListResponse<T> {
  items: T[];
}

export interface PagedResponse<T> extends ListResponse<T> {
  page: number;
  pageSize: number;
  total: number;
}

export interface ErrorResponse {
  error: string;
}
