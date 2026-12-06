import { and, desc, eq, sql } from "drizzle-orm";
import type { BillRole, BillSummary, PagedResponse } from "../api-types";
import type { DB } from "../db/client";
import { billProposers, bills } from "../db/schema";

export async function listBillsByMember(
  db: DB,
  memberId: string,
  opts: { role?: BillRole; page: number; pageSize: number },
): Promise<PagedResponse<BillSummary>> {
  const where = opts.role
    ? and(eq(billProposers.memberId, memberId), eq(billProposers.role, opts.role))
    : eq(billProposers.memberId, memberId);

  const [items, totalRow] = await Promise.all([
    db
      .select({
        id: bills.id,
        billNo: bills.billNo,
        title: bills.title,
        proposeDate: bills.proposeDate,
        committee: bills.committee,
        status: bills.status,
        detailUrl: bills.detailUrl,
        role: billProposers.role,
      })
      .from(billProposers)
      .innerJoin(bills, eq(bills.id, billProposers.billId))
      .where(where)
      .orderBy(desc(bills.proposeDate), desc(bills.id))
      .limit(opts.pageSize)
      .offset((opts.page - 1) * opts.pageSize),
    db.select({ total: sql<number>`count(*)` }).from(billProposers).where(where).get(),
  ]);

  return { items, page: opts.page, pageSize: opts.pageSize, total: totalRow?.total ?? 0 };
}
