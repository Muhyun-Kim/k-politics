import type { BillRole } from "../api-types";

/** 사용자 입력 정규화. 비싼 쿼리를 막기 위해 길이와 범위를 제한한다. */

export function parseKeyword(v: string | undefined, max = 50): string | undefined {
  const s = v?.trim();
  return s ? s.slice(0, max) : undefined;
}

export function parseIntInRange(v: string | undefined, def: number, min: number, max: number): number {
  const n = Number.parseInt(v ?? "", 10);
  if (Number.isNaN(n)) return def;
  return Math.min(Math.max(n, min), max);
}

export function parseRole(v: string | undefined): BillRole | undefined {
  return v === "lead" || v === "co" ? v : undefined;
}

/** LIKE 패턴용 이스케이프 (`ESCAPE '\'`와 함께 사용) */
export function escapeLike(s: string): string {
  return s.replace(/[\\%_]/g, (m) => `\\${m}`);
}
