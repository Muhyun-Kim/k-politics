import type { MiddlewareHandler } from "hono";
import { timingSafeEqual } from "hono/utils/buffer";

/**
 * 빌드 전용 토큰 인증 (docs/requirements.md N-08).
 * `Authorization: Bearer <BUILD_API_TOKEN>`이 맞지 않으면 401.
 * 서버에 토큰이 설정되지 않았으면 모든 요청을 거부한다 (설정 누락 시 열리지 않도록).
 */
export const requireBuildToken: MiddlewareHandler<{ Bindings: Env }> = async (c, next) => {
  const expected = c.env.BUILD_API_TOKEN;
  const header = c.req.header("Authorization") ?? "";
  const provided = header.startsWith("Bearer ") ? header.slice("Bearer ".length) : "";

  if (!expected || !provided || !(await timingSafeEqual(provided, expected))) {
    return c.json({ error: "unauthorized" }, 401);
  }
  await next();
};
