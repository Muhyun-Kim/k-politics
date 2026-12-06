// @ts-check
import { defineConfig } from "astro/config";

export default defineConfig({
  // 모든 페이지를 빌드 시 생성 (docs/decisions/0002)
  output: "static",
  // CSP(style-src 'self')를 지키기 위해 CSS를 항상 외부 파일로 출력
  build: { inlineStylesheets: "never" },
  // 같은 이유로 스크립트도 인라인하지 않음 (script-src 'self')
  vite: { build: { assetsInlineLimit: 0 } },
});
