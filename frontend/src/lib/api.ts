/**
 * backend API 호출 — 빌드 시점(getStaticPaths, frontmatter)에서만 사용한다.
 * 브라우저 코드에서 import 하지 않는다.
 */
import type {
  BillRole,
  BillSummary,
  ListResponse,
  MemberDetail,
  MemberSummary,
  PagedResponse,
} from "@k-politics/backend/api-types";

const API_BASE = (import.meta.env.API_BASE ?? "http://127.0.0.1:8787").replace(/\/$/, "");
const ALLOW_EMPTY = import.meta.env.ALLOW_EMPTY_DATA === "1";
// backend는 빌드 전용 토큰이 없으면 401 (docs/requirements.md N-08)
const BUILD_API_TOKEN = import.meta.env.BUILD_API_TOKEN ?? "";

// API 응답은 엣지에 최대 1시간 캐시된다. 배치 직후 재빌드가 캐시된 옛 데이터를 받지 않도록
// 빌드마다 다른 파라미터를 붙여 캐시를 우회한다 (backend는 모르는 파라미터를 무시).
const BUILD_ID = Date.now().toString(36);

async function get<T>(path: string): Promise<T> {
  const url = new URL(`${API_BASE}${path}`);
  url.searchParams.set("_build", BUILD_ID);
  const res = await fetch(url, { headers: { Authorization: `Bearer ${BUILD_API_TOKEN}` } });
  if (!res.ok) throw new Error(`API ${path} → HTTP ${res.status}`);
  return (await res.json()) as T;
}

export async function fetchMembers(): Promise<MemberSummary[]> {
  try {
    return (await get<ListResponse<MemberSummary>>("/api/members")).items;
  } catch (e) {
    // 운영 빌드에서 빈 사이트가 배포되지 않도록 기본은 실패시킨다
    if (!ALLOW_EMPTY) throw e;
    console.warn(`[api] ${API_BASE} 연결 실패 → 빈 데이터로 빌드 (ALLOW_EMPTY_DATA=1)`);
    return [];
  }
}

export function fetchMember(id: string): Promise<MemberDetail> {
  return get<MemberDetail>(`/api/members/${encodeURIComponent(id)}`);
}

/** 의원의 발의 법안 전체 (페이지를 끝까지 순회) */
export async function fetchAllBills(id: string, role: BillRole): Promise<BillSummary[]> {
  const pageSize = 100;
  const all: BillSummary[] = [];
  for (let page = 1; ; page++) {
    const res = await get<PagedResponse<BillSummary>>(
      `/api/members/${encodeURIComponent(id)}/bills?role=${role}&page=${page}&pageSize=${pageSize}`,
    );
    all.push(...res.items);
    if (all.length >= res.total || res.items.length < pageSize) break;
  }
  return all;
}
