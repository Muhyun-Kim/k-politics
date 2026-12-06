import { Hono } from "hono";
import { cache } from "hono/cache";
import { cors } from "hono/cors";
import { secureHeaders } from "hono/secure-headers";
import { membersRoute } from "./routes/members";

const app = new Hono<{ Bindings: Env }>();

app.use("*", secureHeaders());

app.use("/api/*", async (c, next) => {
  const allowed = c.env.ALLOWED_ORIGINS.split(",").map((s) => s.trim());
  return cors({ origin: allowed, allowMethods: ["GET", "OPTIONS"] })(c, next);
});

// 읽기 전용 서비스: GET/HEAD/OPTIONS 외 거부
app.use("/api/*", async (c, next) => {
  if (!["GET", "HEAD", "OPTIONS"].includes(c.req.method)) return c.json({ error: "method_not_allowed" }, 405);
  await next();
});

// Workers Cache API로 응답 캐시 → 같은 요청이 반복돼도 D1까지 가지 않음 (비용·공격 방어)
// 주의: workers.dev 도메인에서는 Cache API가 동작하지 않으며, 커스텀 도메인에서만 효과가 있다.
app.get(
  "/api/*",
  cache({ cacheName: "k-politics-api", cacheControl: "public, max-age=300, s-maxage=3600" }),
);

const routes = app
  .get("/api/health", (c) => c.json({ ok: true }))
  .route("/api/members", membersRoute);

app.notFound((c) => c.json({ error: "not_found" }, 404));
app.onError((err, c) => {
  console.error(err);
  return c.json({ error: "internal_error" }, 500);
});

export type AppType = typeof routes;
export default app;
