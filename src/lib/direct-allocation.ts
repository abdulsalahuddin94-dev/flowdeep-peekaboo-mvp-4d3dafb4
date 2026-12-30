import { currentUtilization, monthsBetween, periodUtilization, type Employee } from "./employees-store";
import { monthlyCostAllocations } from "./employee-finance";
import { requestAssignees, requestCapacityPercent, requestQuantity, type ResourceRequest } from "./projects-store";

/** An allocation Resources places directly: project, employee, period and share of capacity. */
/** Capacity places the employee on the project (cost follows it, linked); Cost only charges a share of the salary to the project. */
export type AllocationKind = "capacity" | "cost";
/** percent = capacity share, costPercent = salary share (missing = same as capacity). Either can be 0, not both. */
export type DirectAllocationInput = { project: string; employeeId: string; from: string; until: string; percent: number; costPercent?: number; kind?: AllocationKind };
export type DirectAllocationErrors = Partial<Record<"project" | "employee" | "period" | "percent" | "cost", string>>;

/** Every step is required; the period must run forwards and the share is a whole 1-100%. */
export function validateDirectAllocation(input: DirectAllocationInput): DirectAllocationErrors {
  const errors: DirectAllocationErrors = {};
  if (!input.project) errors.project = "Select a project.";
  if (!input.employeeId) errors.employee = "Select an employee.";
  if (!input.from || !input.until) errors.period = "Pick start and end dates.";
  else if (input.until < input.from) errors.period = "End date must be after start date.";
  const cost = input.costPercent ?? input.percent;
  if (!Number.isInteger(input.percent) || input.percent < 0 || input.percent > 100) errors.percent = "Enter a capacity between 0 and 100.";
  else if (!Number.isFinite(cost) || cost < 0 || cost > 100) errors.cost = "Enter a cost between 0 and 100.";
  else if (input.percent === 0 && cost === 0) errors.percent = "Capacity and cost can't both be 0.";
  return errors;
}

/** Peak utilization across the period before and after adding the allocation; over 100 means over-allocated. */
export function allocationImpact(employee: Pick<Employee, "allocations">, from: string, until: string, percent: number) {
  const before = periodUtilization(employee.allocations, from.slice(0, 7), until.slice(0, 7)).peak;
  return { before, after: before + percent };
}

/** Highest cost allocation total across the period's months, before and after adding a cost share. */
export function costAllocationImpact(employee: Employee, from: string, until: string, percent: number) {
  const before = monthsBetween(from.slice(0, 7), until.slice(0, 7)).reduce((peak, month) => Math.max(peak, monthlyCostAllocations(employee, month).total), 0);
  return { before, after: Math.round((before + percent) * 100) / 100 };
}

/** Adds a cost share for each month of the period; months that were linked keep their capacity shares and add this one. */
export function applyCostAllocation(employee: Employee, input: DirectAllocationInput): Employee {
  const costMonthly = { ...(employee.costMonthly ?? {}) };
  for (const month of monthsBetween(input.from.slice(0, 7), input.until.slice(0, 7))) {
    const current = Object.fromEntries(monthlyCostAllocations(employee, month).projects.map((p) => [p.project, p.percent]));
    costMonthly[month] = { ...current, [input.project]: (current[input.project] ?? 0) + input.percent };
  }
  return { ...employee, costMonthly };
}

/** Adds the allocation to the employee. Allocations are bucketed by month, so the period's months are what count. */
export function applyDirectAllocation(employee: Employee, input: DirectAllocationInput, id: string): Employee {
  const cost = input.kind === "cost" ? input.percent : input.costPercent ?? input.percent;
  // Cost without capacity is a salary share only; nothing is placed on the project's capacity.
  if (input.kind === "cost" || input.percent === 0) return applyCostAllocation(employee, { ...input, percent: cost });
  // Months that already have their own cost shares get this project's share added to them.
  const costMonthly = employee.costMonthly ? { ...employee.costMonthly } : undefined;
  if (costMonthly && cost > 0) for (const month of monthsBetween(input.from.slice(0, 7), input.until.slice(0, 7))) if (costMonthly[month]) costMonthly[month] = { ...costMonthly[month], [input.project]: (costMonthly[month][input.project] ?? 0) + cost };
  const allocations = [...employee.allocations, { id, project: input.project, role: employee.role, percent: input.percent, costPercent: cost, from: input.from.slice(0, 7), until: input.until.slice(0, 7) }];
  return {
    ...employee, allocations, util: currentUtilization(allocations), ...(costMonthly ? { costMonthly } : {}),
    projects: employee.projects.includes(input.project) ? employee.projects : [...employee.projects, input.project],
  };
}

export type RequestPlacement = { name: string; percent: number; costPercent?: number; from: string; until: string };
export function fulfilledRequestNames(requests: ResourceRequest[]) {
  return [...new Set(requests.filter((r) => r.status === "Fulfilled").flatMap(requestAssignees))];
}
export function placementFor(req: ResourceRequest, name: string) {
  return req.placements?.[name] ?? { percent: requestCapacityPercent(req), from: req.periodStart ?? req.from, until: req.periodEnd ?? req.until };
}

/** Minimum allocated capacity across the requested months, informational only; it never blocks confirmation. */
export function requestCoveredPercent(req: ResourceRequest): number {
  const start = req.from.slice(0, 7), end = req.until.slice(0, 7);
  let month = start, minimum = Infinity;
  while (month <= end) {
    const total = requestAssignees(req).reduce((sum, name) => {
      const p = placementFor(req, name);
      return sum + (p.from.slice(0, 7) <= month && p.until.slice(0, 7) >= month ? p.percent : 0);
    }, 0);
    minimum = Math.min(minimum, total);
    month = stepAllocationMonth(month, 1);
  }
  return Number.isFinite(minimum) ? minimum : 0;
}
export const requestTargetPercent = (req: ResourceRequest) => requestCapacityPercent(req) * requestQuantity(req);

export function validatePlacements(rows: RequestPlacement[], req: ResourceRequest, pool: Employee[]) {
  if (!rows.length) return "Select at least one person to assign.";
  if (new Set(rows.map((p) => p.name)).size !== rows.length) return "Select each employee only once.";
  for (const row of rows) {
    const person = pool.find((p) => p.name === row.name);
    if (!person || person.active === false || person.deleted || person.role.trim().toLowerCase() !== req.role.trim().toLowerCase() || requestAssignees(req).includes(row.name)) return "Select available employees with the requested role.";
    if (row.percent < 1 || Object.keys(validateDirectAllocation({ ...row, project: req.project, employeeId: person.id })).length) return "Enter valid dates, a capacity between 1 and 100 and a cost between 0 and 100 for every employee.";
    // Capacity and cost are each capped at 100% in every month, checked separately.
    if (allocationImpact(person, row.from, row.until, row.percent).after > 100) return `Capacity allocation can't exceed 100% for ${row.name} in this period.`;
    if (costAllocationImpact(person, row.from, row.until, row.costPercent ?? row.percent).after > 100) return `Cost allocation can't exceed 100% for ${row.name} in this period.`;
  }
  return "";
}

export function applyRequestPlacement(employee: Employee, req: ResourceRequest, row: RequestPlacement): Employee {
  const next = applyDirectAllocation(employee, { ...row, project: req.project, employeeId: employee.id }, req.id);
  return { ...next, allocations: next.allocations.map((a, i) => i === next.allocations.length - 1 ? { ...a, periodStart: row.from, periodEnd: row.until, ...(req.task ? { task: req.task } : {}) } : a), tasks: req.task && !next.tasks.includes(req.task) ? [...next.tasks, req.task] : next.tasks };
}

function stepAllocationMonth(month: string, offset: number) {
  const [year, m] = month.split("-").map(Number);
  return new Date(Date.UTC(year, m - 1 + offset, 1)).toISOString().slice(0, 7);
}

/** Split existing records at the edited month, retaining request IDs and task links. */
export function editMonthlyProjectAllocations(employee: Employee, month: string, values: Record<string, number>): Employee {
  for (const percent of Object.values(values)) if (!Number.isInteger(percent) || percent < 0 || percent > 100) throw new Error("Enter an allocation between 0 and 100.");
  const active = employee.allocations.filter((a) => a.from <= month && a.until >= month);
  const totals = new Map<string, number>();
  active.forEach((a) => totals.set(a.project, (totals.get(a.project) ?? 0) + a.percent));
  const used = new Map<string, number>();
  const count = new Map<string, number>();
  active.forEach((a) => count.set(a.project, (count.get(a.project) ?? 0) + 1));
  const allocations = employee.allocations.flatMap((a) => {
    const value = values[a.project];
    if (value === undefined || a.from > month || a.until < month) return [a];
    const remaining = (count.get(a.project) ?? 1) - 1;
    count.set(a.project, remaining);
    const total = totals.get(a.project) ?? 0;
    const percent = remaining === 0 ? value - (used.get(a.project) ?? 0) : Math.floor(value * (total ? a.percent / total : 1 / active.filter((v) => v.project === a.project).length));
    used.set(a.project, (used.get(a.project) ?? 0) + percent);
    return [
      ...(a.from < month ? [{ ...a, costPercent: a.costPercent ?? a.percent, until: stepAllocationMonth(month, -1) }] : []),
      // Cost keeps its own value: editing capacity never moves it.
      { ...a, from: month, until: month, percent, costPercent: a.costPercent ?? a.percent },
      ...(a.until > month ? [{ ...a, costPercent: a.costPercent ?? a.percent, from: stepAllocationMonth(month, 1) }] : []),
    ];
  });
  return { ...employee, allocations, util: currentUtilization(allocations) };
}
