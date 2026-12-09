import { index, integer, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";

/** 국회의원 (현직 + 해당 대수 전 의원). id = 열린국회정보 MONA_CD (= ALLNAMEMBER NAAS_CD) */
export const members = sqliteTable(
  "members",
  {
    id: text("id").primaryKey(),
    name: text("name").notNull(),
    nameHanja: text("name_hanja"),
    party: text("party"),
    district: text("district"),
    committee: text("committee"),
    electedCount: text("elected_count"), // 예: "초선", "재선"
    units: text("units"), // 당선 대수, 예: "제21대, 제22대"
    photoUrl: text("photo_url"),
    isCurrent: integer("is_current", { mode: "boolean" }).notNull().default(true), // 현직 의원 API에 있는지
    sourceUrl: text("source_url"),
    updatedAt: text("updated_at").notNull(), // ISO8601, 내용이 마지막으로 바뀐 시각
    contentHash: text("content_hash"), // 수집 배치의 변경 비교용 지문 (N-09, ADR 0003)
  },
  (t) => [
    index("members_name_idx").on(t.name),
    index("members_party_idx").on(t.party),
    index("members_current_idx").on(t.isCurrent),
  ],
);

/** 법률안. id = 열린국회정보 BILL_ID */
export const bills = sqliteTable(
  "bills",
  {
    id: text("id").primaryKey(),
    billNo: text("bill_no"),
    title: text("title").notNull(),
    assemblyAge: integer("assembly_age").notNull(), // 국회 대수 (22 등)
    committee: text("committee"),
    proposeDate: text("propose_date"), // YYYY-MM-DD
    status: text("status"), // 처리 결과 (원문 그대로)
    detailUrl: text("detail_url"),
    updatedAt: text("updated_at").notNull(), // 내용이 마지막으로 바뀐 시각
    contentHash: text("content_hash"), // 법안 내용 지문 (N-09, ADR 0003)
    proposersHash: text("proposers_hash"), // 발의자 목록 지문. 발의 관계를 다 쓴 뒤에 기록
  },
  (t) => [index("bills_propose_date_idx").on(t.proposeDate)],
);

/** 법안-의원 발의 관계 (대표발의 lead / 공동발의 co) */
export const billProposers = sqliteTable(
  "bill_proposers",
  {
    billId: text("bill_id")
      .notNull()
      .references(() => bills.id, { onDelete: "cascade" }),
    memberId: text("member_id")
      .notNull()
      .references(() => members.id, { onDelete: "cascade" }),
    role: text("role", { enum: ["lead", "co"] }).notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.billId, t.memberId] }),
    index("bill_proposers_member_idx").on(t.memberId, t.role),
  ],
);

/** 본회의 표결 결과 (F-04, 수집은 미구현) */
export const voteResults = sqliteTable(
  "vote_results",
  {
    billId: text("bill_id")
      .notNull()
      .references(() => bills.id, { onDelete: "cascade" }),
    memberId: text("member_id")
      .notNull()
      .references(() => members.id, { onDelete: "cascade" }),
    result: text("result", { enum: ["yes", "no", "abstain", "absent"] }).notNull(),
    voteDate: text("vote_date"),
  },
  (t) => [primaryKey({ columns: [t.billId, t.memberId] }), index("vote_results_member_idx").on(t.memberId)],
);

/** 전과 기록 (F-05). 선관위 후보자 등록 자료를 원문 그대로 입력 */
export const criminalRecords = sqliteTable(
  "criminal_records",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    memberId: text("member_id")
      .notNull()
      .references(() => members.id, { onDelete: "cascade" }),
    electionName: text("election_name").notNull(), // 기준 선거 (예: 제22대 국회의원선거)
    offense: text("offense").notNull(), // 죄명 (원문)
    sentence: text("sentence"), // 형량 (원문)
    decidedOn: text("decided_on"), // 확정일
    sourceUrl: text("source_url").notNull(),
    sourceCheckedAt: text("source_checked_at").notNull(), // 원문 대조 일시
  },
  (t) => [index("criminal_records_member_idx").on(t.memberId)],
);

/** 수집 배치 실행 이력 */
export const ingestRuns = sqliteTable("ingest_runs", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  source: text("source").notNull(),
  startedAt: text("started_at").notNull(),
  finishedAt: text("finished_at"),
  status: text("status", { enum: ["success", "partial", "failed"] }).notNull(), // partial: 쓰기 상한으로 남은 것이 있음
  note: text("note"),
});
