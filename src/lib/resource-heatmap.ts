import { employeeMonth } from "@/lib/employee-finance";
import type { Employee } from "@/lib/employees-store";

export const HEATMAP_PAGE_SIZE = 16;

export function filterHeatmapMembers<T extends { name: string; role: string; dept: string }>(
  members: T[], query: string, department: string, roles: string[],
): T[] {
  const nameQuery = query.trim().toLowerCase();
  return members.filter((member) =>
    (!nameQuery || member.name.toLowerCase().includes(nameQuery)) &&
    (department === "all" || member.dept === department) &&
    (roles.length === 0 || roles.includes(member.role)),
  );
}

/** Allocation from this percent up to 100% reads as fully used (green); anything lower is under-used (yellow). */
export const HEATMAP_FULL_FROM = 80;

export type HeatmapTone = "empty" | "under" | "full" | "over";

export type HeatmapCell = { percent: number; noCapacity: boolean; tone: HeatmapTone };

/**
 * One heatmap cell for a "YYYY-MM" month. A month with assigned hours but no
 * available capacity counts as over allocated: there is nothing to charge the
 * work against, however small the allocation percentage looks.
 */
export function heatmapCellState(employee: Employee, month: string): HeatmapCell {
  const value = employeeMonth(employee, month);
  const percent = value.utilization;
  const noCapacity = value.noCapacityWithHours;
  const tone: HeatmapTone = percent === 0 ? "empty"
    : noCapacity || percent > 100 ? "over"
    : percent >= HEATMAP_FULL_FROM ? "full"
    : "under";
  return { percent, noCapacity, tone };
}
