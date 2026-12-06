import { Hono } from "hono";
import { createDb } from "../db/client";
import { parseIntInRange, parseKeyword, parseRole } from "../lib/params";
import { listBillsByMember } from "../repositories/bills";
import { getMemberDetail, listMembers } from "../repositories/members";

const MEMBER_ID = /^[A-Za-z0-9_-]{1,32}$/;

export const membersRoute = new Hono<{ Bindings: Env }>()
  .get("/", async (c) => {
    const db = createDb(c.env.DB);
    const items = await listMembers(db, {
      q: parseKeyword(c.req.query("q")),
      party: parseKeyword(c.req.query("party")),
    });
    return c.json({ items });
  })
  .get("/:id", async (c) => {
    const id = c.req.param("id");
    if (!MEMBER_ID.test(id)) return c.json({ error: "invalid_id" }, 400);
    const member = await getMemberDetail(createDb(c.env.DB), id);
    if (!member) return c.json({ error: "not_found" }, 404);
    return c.json(member);
  })
  .get("/:id/bills", async (c) => {
    const id = c.req.param("id");
    if (!MEMBER_ID.test(id)) return c.json({ error: "invalid_id" }, 400);
    const result = await listBillsByMember(createDb(c.env.DB), id, {
      role: parseRole(c.req.query("role")),
      page: parseIntInRange(c.req.query("page"), 1, 1, 10_000),
      pageSize: parseIntInRange(c.req.query("pageSize"), 50, 1, 100),
    });
    return c.json(result);
  });
