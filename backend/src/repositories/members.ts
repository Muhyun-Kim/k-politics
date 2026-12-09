import { and, asc, desc, eq, sql } from "drizzle-orm";
import type { BillRole, MemberDetail, MemberSummary } from "../api-types";
import type { DB } from "../db/client";
import { billProposers, criminalRecords, ingestRuns, members } from "../db/schema";
import { escapeLike } from "../lib/params";

const MAX_MEMBERS = 500; // 현직 300 + 전 의원

export async function listMembers(db: DB, opts: { q?: string; party?: string }): Promise<MemberSummary[]> {
  const conds = [];
  if (opts.q) conds.push(sql`${members.name} LIKE ${`%${escapeLike(opts.q)}%`} ESCAPE '\\'`);
  if (opts.party) conds.push(eq(members.party, opts.party));

  return db
    .select({
      id: members.id,
      name: members.name,
      party: members.party,
      district: members.district,
      electedCount: members.electedCount,
      isCurrent: members.isCurrent,
    })
    .from(members)
    .where(conds.length ? and(...conds) : undefined)
    .orderBy(desc(members.isCurrent), asc(members.name))
    .limit(MAX_MEMBERS);
}

export async function getMemberDetail(db: DB, id: string): Promise<MemberDetail | null> {
  const [member, records, counts, lastRun] = await Promise.all([
    db.select().from(members).where(eq(members.id, id)).get(),
    db
      .select({
        electionName: criminalRecords.electionName,
        offense: criminalRecords.offense,
        sentence: criminalRecords.sentence,
        decidedOn: criminalRecords.decidedOn,
        sourceUrl: criminalRecords.sourceUrl,
        sourceCheckedAt: criminalRecords.sourceCheckedAt,
      })
      .from(criminalRecords)
      .where(eq(criminalRecords.memberId, id))
      .orderBy(asc(criminalRecords.id)),
    db
      .select({ role: billProposers.role, count: sql<number>`count(*)` })
      .from(billProposers)
      .where(eq(billProposers.memberId, id))
      .groupBy(billProposers.role),
    // 수집일 = 마지막으로 끝까지 성공한 수집 (partial은 제외, ADR 0003)
    db
      .select({ finishedAt: ingestRuns.finishedAt })
      .from(ingestRuns)
      .where(and(eq(ingestRuns.source, "assembly"), eq(ingestRuns.status, "success")))
      .orderBy(desc(ingestRuns.id))
      .limit(1),
  ]);
  if (!member) return null;

  const billCounts: Record<BillRole, number> = { lead: 0, co: 0 };
  for (const c of counts) billCounts[c.role] = c.count;

  return {
    id: member.id,
    name: member.name,
    nameHanja: member.nameHanja,
    party: member.party,
    district: member.district,
    committee: member.committee,
    electedCount: member.electedCount,
    isCurrent: member.isCurrent,
    units: member.units,
    photoUrl: member.photoUrl,
    sourceUrl: member.sourceUrl,
    updatedAt: member.updatedAt,
    checkedAt: lastRun[0]?.finishedAt ?? null,
    billCounts,
    criminalRecords: records,
  };
}
