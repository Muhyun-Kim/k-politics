import { Hono } from "hono";
import { cache } from "hono/cache";
import { secureHeaders } from "hono/secure-headers";
import { requireBuildToken } from "./lib/auth";
import { membersRoute } from "./routes/members";

const app = new Hono<{ Bindings: Env }>();

app.use("*", secureHeaders());

// 빌드 전용 API (N-08): 토큰 확인을 캐시보다 먼저 해서 인증되지 않은 요청은 캐시·DB에 닿지 않게 한다.
// 브라우저에서 호출하지 않으므로 CORS는 두지 않는다.
app.use("/api/*", requireBuildToken);

// 읽기 전용 서비스: GET/HEAD 외 거부
app.use("/api/*", async (c, next) => {
  if (!["GET", "HEAD"].includes(c.req.method)) return c.json({ error: "method_not_allowed" }, 405);
  await next();
});

// Workers Cache API로 응답 캐시 → 같은 요청이 반복돼도 D1까지 가지 않음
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
