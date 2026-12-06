/**
 * Material 3 색 토큰 생성기 (개발 시점 전용).
 *
 *   npm run theme -w frontend
 *   (material-color-utilities 0.4.0은 확장자 없는 import 때문에 순수 node로는 실행되지 않아 tsx로 실행한다)
 *
 * 기준 색(SEED) 하나에서 Material 공식 알고리즘으로 밝은·어두운 테마의 색 역할을 만들어
 * src/styles/tokens.css 에 쓴다. 색 값을 직접 고르지 않는다 (design.md 2장).
 * 중립 원칙상 채도가 낮은 SchemeNeutral 을 쓴다.
 */
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { argbFromHex, Hct, hexFromArgb, MaterialDynamicColors, SchemeNeutral } from "@material/material-color-utilities";

const SEED = "#5f6f81"; // 채도가 낮은 회청색 (슬레이트)
const OUT = fileURLToPath(new URL("../src/styles/tokens.css", import.meta.url));

/** CSS 변수 이름 → MaterialDynamicColors 속성 */
const ROLES = {
  primary: "primary",
  "on-primary": "onPrimary",
  "primary-container": "primaryContainer",
  "on-primary-container": "onPrimaryContainer",
  secondary: "secondary",
  "on-secondary": "onSecondary",
  "secondary-container": "secondaryContainer",
  "on-secondary-container": "onSecondaryContainer",
  error: "error",
  "on-error": "onError",
  surface: "surface",
  "on-surface": "onSurface",
  "on-surface-variant": "onSurfaceVariant",
  "surface-container-lowest": "surfaceContainerLowest",
  "surface-container-low": "surfaceContainerLow",
  "surface-container": "surfaceContainer",
  "surface-container-high": "surfaceContainerHigh",
  "surface-container-highest": "surfaceContainerHighest",
  outline: "outline",
  "outline-variant": "outlineVariant",
  "inverse-surface": "inverseSurface",
  "inverse-on-surface": "inverseOnSurface",
};

function block(isDark) {
  const scheme = new SchemeNeutral(Hct.fromInt(argbFromHex(SEED)), isDark, 0);
  return Object.entries(ROLES)
    .map(([name, key]) => `  --md-sys-color-${name}: ${hexFromArgb(MaterialDynamicColors[key].getArgb(scheme))};`)
    .join("\n");
}

const css = `/* 자동 생성 파일: 직접 수정하지 말 것. frontend/scripts/generate-theme.mjs (seed ${SEED}, SchemeNeutral) */
:root {
  color-scheme: light dark;
${block(false)}
}

@media (prefers-color-scheme: dark) {
  :root {
${block(true).replace(/^/gm, "  ")}
  }
}
`;

writeFileSync(OUT, css);
console.log(`생성 완료: ${OUT}`);
