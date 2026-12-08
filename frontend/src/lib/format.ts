/** ISO8601 → "2026. 12. 6." (KST) */
export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "-";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul" });
}

/**
 * 법안 처리 상태 표시 (docs/requirements.md F-10, design.md 9장).
 * 원문을 그대로 두고, 값이 없을 때와 반영폐기 계열만 보충한다.
 */
export function formatBillStatus(status: string | null | undefined): { label: string; note: string | null } {
  if (!status) return { label: "계류 중", note: null };
  if (status === "대안반영폐기") return { label: status, note: "내용이 위원회 대안에 반영됨" };
  if (status === "수정안반영폐기") return { label: status, note: "내용이 수정안에 반영됨" };
  return { label: status, note: null };
}
