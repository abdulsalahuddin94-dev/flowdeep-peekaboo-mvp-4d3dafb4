import { formatDateWithYear } from "./date-format";
import type { EmployeeOvertime } from "./employees-store";

/** Calendar days an overtime record covers, both ends included. */
export function overtimeDays(from: string, until?: string): number {
  if (!from) return 0;
  const end = until && until >= from ? until : from;
  return Math.round((new Date(`${end}T00:00:00Z`).getTime() - new Date(`${from}T00:00:00Z`).getTime()) / 86400000) + 1;
}

/** One day reads "01 Dec, 2026"; a run of days reads "01 Dec, 2026 → 30 Apr, 2027". */
export function overtimePeriodLabel(record: Pick<EmployeeOvertime, "date" | "until">): string {
  return record.until && record.until !== record.date ? `${formatDateWithYear(record.date)} → ${formatDateWithYear(record.until)}` : formatDateWithYear(record.date);
}
