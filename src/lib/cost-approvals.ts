import { useSyncExternalStore } from "react";
import { monthsBetween, type Employee } from "./employees-store";
import { applyCostAllocation } from "./direct-allocation";

export type CostApprovalStatus = "Pending" | "Approved" | "Declined";
/** A cost share proposed when a resource request is fulfilled; finance approves it before it is charged. */
export type CostApproval = {
  id: string; requestId: string; employeeId: string; employeeName: string; project: string;
  from: string; until: string; percent: number; status: CostApprovalStatus;
  submittedBy: string; submittedOn: string; decidedOn?: string; declineReason?: string;
};

const storageKey = "pmo.cost-approvals.v1";
/** Demo rows so the page shows each status before any request is fulfilled. */
const DEMO: CostApproval[] = [
  { id: "CA-demo-1", requestId: "", employeeId: "EMP-001", employeeName: "Sara Al-Rashid", project: "ERP System Upgrade", from: "2027-01-01", until: "2027-03-31", percent: 50, status: "Pending", submittedBy: "Resources", submittedOn: "2026-12-28" },
  { id: "CA-demo-2", requestId: "", employeeId: "EMP-004", employeeName: "Omar Haddad", project: "Warehouse Robotics", from: "2027-01-01", until: "2027-06-30", percent: 30, status: "Pending", submittedBy: "Resources", submittedOn: "2026-12-27" },
  { id: "CA-demo-3", requestId: "", employeeId: "EMP-005", employeeName: "Priya Iyer", project: "AI Forecasting Engine", from: "2026-11-01", until: "2027-02-28", percent: 100, status: "Approved", submittedBy: "Resources", submittedOn: "2026-10-25", decidedOn: "2026-10-28" },
  { id: "CA-demo-4", requestId: "", employeeId: "EMP-002", employeeName: "John Smith", project: "Customer Portal v3", from: "2026-12-01", until: "2027-01-31", percent: 25, status: "Declined", submittedBy: "Resources", submittedOn: "2026-11-20", decidedOn: "2026-11-22", declineReason: "Customer Portal v3 has no budget left for this period; charge it to the department instead." },
];
let state: CostApproval[] = DEMO;
let loaded = false;
const listeners = new Set<() => void>();
function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try { const saved = JSON.parse(window.localStorage.getItem(storageKey) ?? "null"); if (Array.isArray(saved)) state = saved; } catch { /* Start empty. */ }
}
function save(next: CostApproval[]) { state = next; try { window.localStorage.setItem(storageKey, JSON.stringify(next)); } catch { /* Keep session data. */ } listeners.forEach((fn) => fn()); }
function subscribe(fn: () => void) { load(); listeners.add(fn); return () => { listeners.delete(fn); }; }


export function useCostApprovals() {
  const approvals = useSyncExternalStore(subscribe, () => state, () => DEMO);
  return {
    approvals,
    addCostApproval: (input: Omit<CostApproval, "id" | "status" | "submittedOn">) => { load(); save([{ ...input, id: `CA-${Date.now().toString(36)}-${state.length}`, status: "Pending", submittedOn: new Date().toISOString().slice(0, 10) }, ...state]); },
    decideCostApproval: (id: string, status: Exclude<CostApprovalStatus, "Pending">, reason?: string) => save(state.map((a) => a.id === id ? { ...a, status, decidedOn: new Date().toISOString().slice(0, 10), ...(reason ? { declineReason: reason } : {}) } : a)),
  };
}

/** Total salary the proposal charges over its whole period. */
export function costApprovalAmount(employee: Employee | undefined, a: Pick<CostApproval, "from" | "until" | "percent">) {
  if (!employee) return 0;
  return Math.round(monthsBetween(a.from.slice(0, 7), a.until.slice(0, 7)).length * employee.salary * a.percent / 100 * 100) / 100;
}

/** Approving writes the proposed share onto the placement (or as a cost-only share when there is no capacity placement). */
export function applyApprovedCost(employee: Employee, a: CostApproval): Employee {
  const placed = employee.allocations.some((x) => x.id === a.requestId && x.project === a.project);
  if (!placed) return applyCostAllocation(employee, { project: a.project, employeeId: employee.id, from: a.from, until: a.until, percent: a.percent });
  const months = new Set(monthsBetween(a.from.slice(0, 7), a.until.slice(0, 7)));
  const costMonthly = employee.costMonthly ? Object.fromEntries(Object.entries(employee.costMonthly).map(([m, shares]) => [m, months.has(m) ? { ...shares, [a.project]: (shares[a.project] ?? 0) + a.percent } : shares])) : undefined;
  return { ...employee, allocations: employee.allocations.map((x) => x.id === a.requestId && x.project === a.project ? { ...x, costPercent: a.percent } : x), ...(costMonthly ? { costMonthly } : {}) };
}
