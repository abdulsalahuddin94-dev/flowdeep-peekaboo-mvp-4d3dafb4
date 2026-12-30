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
/** Demo rows covering every status (with decline reasons) so the prototype shows each case. */
const DEMO: CostApproval[] = [
  { id: "CA-demo-1", requestId: "RR-101", employeeId: "EMP-001", employeeName: "Sara Al-Rashid", project: "ERP System Upgrade", from: "2027-01-01", until: "2027-03-31", percent: 50, status: "Pending", submittedBy: "Resources", submittedOn: "2026-12-28" },
  { id: "CA-demo-2", requestId: "RR-102", employeeId: "EMP-004", employeeName: "Omar Haddad", project: "Warehouse Robotics", from: "2027-01-01", until: "2027-06-30", percent: 30, status: "Pending", submittedBy: "Resources", submittedOn: "2026-12-27" },
  { id: "CA-demo-5", requestId: "RR-103", employeeId: "EMP-010", employeeName: "Khalid Mansour", project: "Data Lake Foundation", from: "2027-02-01", until: "2027-07-31", percent: 60, status: "Pending", submittedBy: "Resources", submittedOn: "2026-12-29" },
  { id: "CA-demo-6", requestId: "", employeeId: "EMP-006", employeeName: "Liam Walker", project: "Procurement Modernization", from: "2027-01-01", until: "2027-12-31", percent: 20, status: "Pending", submittedBy: "Resources", submittedOn: "2026-12-30" },
  { id: "CA-demo-7", requestId: "RR-104", employeeId: "EMP-013", employeeName: "Rana Saleh", project: "Customer Portal v3", from: "2026-12-01", until: "2027-04-30", percent: 100, status: "Pending", submittedBy: "Resources", submittedOn: "2026-12-26" },
  { id: "CA-demo-3", requestId: "RR-090", employeeId: "EMP-005", employeeName: "Priya Iyer", project: "AI Forecasting Engine", from: "2026-11-01", until: "2027-02-28", percent: 100, status: "Approved", submittedBy: "Resources", submittedOn: "2026-10-25", decidedOn: "2026-10-28" },
  { id: "CA-demo-8", requestId: "RR-088", employeeId: "EMP-008", employeeName: "Diego Ortiz", project: "Salesforce Migration", from: "2026-09-01", until: "2026-12-31", percent: 40, status: "Approved", submittedBy: "Resources", submittedOn: "2026-08-20", decidedOn: "2026-08-22" },
  { id: "CA-demo-9", requestId: "RR-086", employeeId: "EMP-012", employeeName: "Youssef Amin", project: "Smart Grid Pilot", from: "2026-10-01", until: "2027-03-31", percent: 75, status: "Approved", submittedBy: "Resources", submittedOn: "2026-09-15", decidedOn: "2026-09-18" },
  { id: "CA-demo-4", requestId: "RR-084", employeeId: "EMP-002", employeeName: "John Smith", project: "Customer Portal v3", from: "2026-12-01", until: "2027-01-31", percent: 25, status: "Declined", submittedBy: "Resources", submittedOn: "2026-11-20", decidedOn: "2026-11-22", declineReason: "Customer Portal v3 has no budget left for this period; charge it to the department instead." },
  { id: "CA-demo-10", requestId: "RR-082", employeeId: "EMP-009", employeeName: "Nadia Farouk", project: "Mobile Workforce App", from: "2026-11-01", until: "2027-01-31", percent: 50, status: "Declined", submittedBy: "Resources", submittedOn: "2026-10-30", decidedOn: "2026-11-02", declineReason: "Nadia's salary is already 100% charged to Coastal Refinery Expansion in these months. Lower that share first, then resubmit." },
  { id: "CA-demo-11", requestId: "", employeeId: "EMP-011", employeeName: "Laila Hassan", project: "Document AI Pilot", from: "2027-01-01", until: "2027-02-28", percent: 30, status: "Declined", submittedBy: "Resources", submittedOn: "2026-12-18", decidedOn: "2026-12-21", declineReason: "The project hasn't been approved for 2027 funding yet. Resubmit once the budget is released." },
  { id: "CA-demo-12", requestId: "RR-080", employeeId: "EMP-007", employeeName: "Hana Tanaka", project: "EPC Substation Bravo", from: "2026-10-01", until: "2026-12-31", percent: 15, status: "Declined", submittedBy: "Resources", submittedOn: "2026-09-25", decidedOn: "2026-09-29", declineReason: "Procurement support is overhead under the contract terms, not a project cost." },
];
let state: CostApproval[] = DEMO;
let loaded = false;
const listeners = new Set<() => void>();
function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const saved = JSON.parse(window.localStorage.getItem(storageKey) ?? "null");
    // Saved data keeps its own rows and decisions; demo rows it has never seen are added after them.
    if (Array.isArray(saved)) { const ids = new Set(saved.map((a: CostApproval) => a.id)); state = [...saved, ...DEMO.filter((a) => !ids.has(a.id))]; }
  } catch { /* Start empty. */ }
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
