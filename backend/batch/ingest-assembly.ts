/**
 * 열린국회정보 Open API → D1 반영용 SQL 파일 생성.
 *
 *   npm run batch:assembly          # .batch/assembly.sql 생성 (원본 응답은 .batch/raw/에 저장)
 *   npm run batch:assembly -- --from-cache   # API를 다시 호출하지 않고 .batch/raw/로 SQL만 다시 생성
 *   npm run batch:apply:local       # 로컬 D1에 반영
 *   npm run batch:apply:remote      # 운영 D1에 반영 (CI)
 *
 * 서비스 ID와 필드명은 docs/data-sources.md 참고.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";

if (existsSync(".env")) process.loadEnvFile(".env");

const API_KEY = process.env.ASSEMBLY_API_KEY;
const AGE = Number(process.env.ASSEMBLY_AGE ?? "22");
const OUT = resolve(".batch/assembly.sql");
const RAW_DIR = resolve(".batch/raw");
const FROM_CACHE = process.argv.includes("--from-cache");
const BASE = "https://open.assembly.go.kr/portal/openapi";
const SERVICE = {
  members: "nwvrqwxyaytdsfvhu", // 국회의원 인적사항 (현직만)
  allMembers: "ALLNAMEMBER", // 역대 국회의원 (전 의원 보완·사진)
  bills: "nzmimeepazxkubdpn", // 의원 발의 법률안
} as const;
const PAGE_SIZE = 100;

type Row = Record<string, string | number | null | undefined>;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** 캐시 모드면 .batch/raw/에서 읽고, 아니면 API를 호출한 뒤 원본을 .batch/raw/에 저장 */
async function load(service: string, params: Record<string, string> = {}): Promise<Row[]> {
  const file = resolve(RAW_DIR, `${service}${params.AGE ? `-${params.AGE}` : ""}.json`);
  if (FROM_CACHE) {
    if (!existsSync(file)) throw new Error(`캐시 없음: ${file} (먼저 --from-cache 없이 실행)`);
    return JSON.parse(readFileSync(file, "utf-8")) as Row[];
  }
  const rows = await fetchAll(service, params);
  mkdirSync(RAW_DIR, { recursive: true });
  writeFileSync(file, JSON.stringify(rows));
  return rows;
}

async function fetchAll(service: string, params: Record<string, string> = {}): Promise<Row[]> {
  const rows: Row[] = [];
  for (let page = 1; ; page++) {
    const url = new URL(`${BASE}/${service}`);
    url.search = new URLSearchParams({
      ...(API_KEY ? { KEY: API_KEY } : {}), // 키가 없으면 샘플 모드 (5건만 응답)
      Type: "json",
      pIndex: String(page),
      pSize: String(PAGE_SIZE),
      ...params,
    }).toString();

    const res = await fetch(url);
    if (!res.ok) throw new Error(`${service} page ${page}: HTTP ${res.status}`);
    const json = (await res.json()) as Record<string, unknown>;

    const body = json[service] as [{ head: [{ list_total_count: number }] }, { row: Row[] }] | undefined;
    if (!body) {
      const result = json.RESULT as { CODE?: string; MESSAGE?: string } | undefined;
      if (result?.CODE === "INFO-200") break; // 데이터 없음
      throw new Error(`${service} 예상치 못한 응답: ${JSON.stringify(json).slice(0, 300)}`);
    }

    const pageRows = body[1]?.row ?? [];
    rows.push(...pageRows);
    const total = body[0]?.head?.[0]?.list_total_count ?? 0;
    console.log(`  ${service} ${rows.length}/${total}`);
    if (rows.length >= total || pageRows.length < PAGE_SIZE) break;
    await sleep(200); // 공공 API에 부담을 주지 않도록
  }
  return rows;
}

/** SQL 리터럴 (SQLite). 문자열은 작은따옴표를 이스케이프한다. */
function lit(v: unknown): string {
  if (v === null || v === undefined || v === "") return "NULL";
  if (typeof v === "number") return Number.isFinite(v) ? String(v) : "NULL";
  return `'${String(v).replace(/'/g, "''")}'`;
}

const str = (v: unknown) => (v === null || v === undefined ? null : String(v).trim() || null);

function upsert(table: string, row: Record<string, unknown>, conflict: string[]): string {
  const cols = Object.keys(row);
  const updates = cols.filter((c) => !conflict.includes(c)).map((c) => `${c}=excluded.${c}`);
  return `INSERT INTO ${table} (${cols.join(",")}) VALUES (${cols.map((c) => lit(row[c])).join(",")}) ON CONFLICT(${conflict.join(",")}) DO UPDATE SET ${updates.join(",")};`;
}

async function main() {
  if (!API_KEY && !FROM_CACHE) {
    if (process.env.CI) throw new Error("ASSEMBLY_API_KEY가 없습니다 (GitHub Secrets 확인).");
    console.warn("⚠️ ASSEMBLY_API_KEY 없음 → 샘플 모드 (서비스별 5건만 수집, 로컬 확인용)");
  }
  const now = new Date().toISOString();
  const sql: string[] = [];

  console.log("의원 인적사항 수집");
  const memberRows = await load(SERVICE.members);
  const allRows = await load(SERVICE.allMembers);
  const allByCode = new Map(allRows.map((r) => [str(r.NAAS_CD), r]));
  const currentIds = new Set<string>();
  const nameToIds = new Map<string, string[]>();
  for (const r of memberRows) {
    const id = str(r.MONA_CD);
    const name = str(r.HG_NM);
    if (!id || !name) continue;
    nameToIds.set(name, [...(nameToIds.get(name) ?? []), id]);
    currentIds.add(id);
    sql.push(
      upsert(
        "members",
        {
          id,
          name,
          name_hanja: str(r.HJ_NM),
          party: str(r.POLY_NM),
          district: str(r.ORIG_NM),
          committee: str(r.CMITS),
          elected_count: str(r.REELE_GBN_NM),
          units: str(r.UNITS),
          photo_url: str(allByCode.get(id)?.NAAS_PIC),
          is_current: 1,
          source_url: "https://open.assembly.go.kr",
          updated_at: now,
        },
        ["id"],
      ),
    );
  }

  // 해당 대수 전 의원: 역대 의원 API에 "제N대"가 있지만 현직 목록에 없는 사람
  // 여러 대수에 걸친 의원은 정당·지역구가 "A/B"처럼 대수별로 나열되므로 마지막(최근) 값을 쓴다
  const lastPart = (v: unknown) => str(str(v)?.split("/").at(-1));
  let formerCount = 0;
  for (const r of allRows) {
    const id = str(r.NAAS_CD);
    const name = str(r.NAAS_NM);
    if (!id || !name || currentIds.has(id)) continue;
    if (!(str(r.GTELT_ERACO) ?? "").split(",").some((u) => u.trim() === `제${AGE}대`)) continue;
    formerCount++;
    nameToIds.set(name, [...(nameToIds.get(name) ?? []), id]);
    sql.push(
      upsert(
        "members",
        {
          id,
          name,
          name_hanja: str(r.NAAS_CH_NM),
          party: lastPart(r.PLPT_NM),
          district: lastPart(r.ELECD_NM),
          committee: lastPart(r.BLNG_CMIT_NM),
          elected_count: str(r.RLCT_DIV_NM),
          units: str(r.GTELT_ERACO),
          photo_url: str(r.NAAS_PIC),
          is_current: 0,
          source_url: "https://open.assembly.go.kr",
          updated_at: now,
        },
        ["id"],
      ),
    );
  }
  console.log(`  전 의원 (제${AGE}대): ${formerCount}명`);

  console.log(`발의 법률안 수집 (제${AGE}대)`);
  const billRows = await load(SERVICE.bills, { AGE: String(AGE) });
  const memberIds = new Set([...nameToIds.values()].flat());
  const ambiguous = new Set<string>();
  const unknownCodes = new Map<string, number>(); // 코드 → 등장 횟수
  /** 의원 코드(MONA_CD)로 연결. 코드가 없을 때만 이름으로 보조 연결 (동명이인은 건너뜀) */
  const resolveMember = (code: string | undefined, name: string | undefined): string | undefined => {
    if (code) {
      if (memberIds.has(code)) return code;
      unknownCodes.set(code, (unknownCodes.get(code) ?? 0) + 1); // 현재 의원 목록에 없는 코드 (사직·궐원 등) → FK 위반 방지를 위해 건너뜀
      return undefined;
    }
    if (!name) return undefined;
    const ids = nameToIds.get(name);
    if (ids?.length === 1) return ids[0];
    if (ids && ids.length > 1) ambiguous.add(name);
    return undefined;
  };
  const splitList = (v: unknown) =>
    (str(v) ?? "")
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

  for (const r of billRows) {
    const id = str(r.BILL_ID);
    const title = str(r.BILL_NAME);
    if (!id || !title) continue;
    sql.push(
      upsert(
        "bills",
        {
          id,
          bill_no: str(r.BILL_NO),
          title,
          assembly_age: AGE,
          committee: str(r.COMMITTEE),
          propose_date: str(r.PROPOSE_DT),
          status: str(r.PROC_RESULT),
          detail_url: str(r.DETAIL_LINK),
          updated_at: now,
        },
        ["id"],
      ),
    );

    // 발의자 관계는 매번 다시 만든다 (공동발의 철회 등을 반영)
    sql.push(`DELETE FROM bill_proposers WHERE bill_id=${lit(id)};`);
    // 대표발의: 공동대표발의면 여러 명 (예: "A1,B2,C3" / "신장식,김남근,한창민")
    const leadCodes = splitList(r.RST_MONA_CD);
    const leadIds = leadCodes.length
      ? leadCodes.map((c) => resolveMember(c, undefined))
      : splitList(r.RST_PROPOSER).map((n) => resolveMember(undefined, n));
    for (const mid of leadIds) {
      if (mid) sql.push(`INSERT OR IGNORE INTO bill_proposers (bill_id,member_id,role) VALUES (${lit(id)},${lit(mid)},'lead');`);
    }
    // 공동발의: 코드 목록이 있으면 코드로, 없으면 이름 목록으로
    const coCodes = splitList(r.PUBL_MONA_CD);
    const coIds = coCodes.length
      ? coCodes.map((c) => resolveMember(c, undefined))
      : splitList(r.PUBL_PROPOSER).map((n) => resolveMember(undefined, n));
    for (const mid of coIds) {
      if (mid) sql.push(`INSERT OR IGNORE INTO bill_proposers (bill_id,member_id,role) VALUES (${lit(id)},${lit(mid)},'co');`);
    }
  }

  const note = `members=${memberRows.length}+former=${formerCount}, bills=${billRows.length}, unknown_codes=${unknownCodes.size}종/${[...unknownCodes.values()].reduce((a, b) => a + b, 0)}건, ambiguous_names=${[...ambiguous].join("|") || "-"}`;
  sql.push(
    `INSERT INTO ingest_runs (source,started_at,finished_at,status,note) VALUES ('assembly',${lit(now)},${lit(new Date().toISOString())},'success',${lit(note)});`,
  );

  mkdirSync(dirname(OUT), { recursive: true });
  writeFileSync(OUT, `${sql.join("\n")}\n`);
  console.log(`완료: ${OUT} (${sql.length} statements) — ${note}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
