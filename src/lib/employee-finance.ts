import { monthRange, type Employee } from "./employees-store";

/** Existing capacity overrides that a bulk capacity plan would replace. Salary-only months do not count. */
export function capacityOverrideMonths(employee: Pick<Employee, "monthly">, startMonth: string, months: number) {
  return monthRange(startMonth, months).filter((month) => employee.monthly[month]?.capacity !== undefined);
}

/** Working days used to prorate absence against monthly capacity. */
const WORKING_DAYS_PER_MONTH = 22;

function overlapDays(from: string, until: string, month: string): number {
  const [y, m] = month.split("-").map(Number);
  const monthStart = new Date(Date.UTC(y, m - 1, 1));
  const monthEnd = new Date(Date.UTC(y, m, 0));
  const start = new Date(`${from}T00:00:00Z`);
  const end = new Date(`${until}T00:00:00Z`);
  const a = start > monthStart ? start : monthStart;
  const b = end < monthEnd ? end : monthEnd;
  if (b < a) return 0;
  return Math.round((b.getTime() - a.getTime()) / 86400000) + 1;
}

/** Salary, capacity and project charges for one "YYYY-MM" month, honouring per-month plan overrides. */
export function employeeMonth(employee: Employee, month: string) {
  const override = employee.monthly?.[month] ?? {};
  const baseSalary = month < employee.joinedOn.slice(0, 7) ? 0 : employee.salary;
  const salary = override.salary ?? baseSalary;
  const capacity = override.capacity ?? employee.capacity;
  const allocations = employee.allocations.filter((a) => (!a.from || a.from <= month) && (!a.until || a.until >= month));
  const utilization = allocations.reduce((sum, a) => sum + a.percent, 0);
  const denominator = Math.max(100, utilization);
  const costDenominator = Math.max(100, allocations.reduce((sum, a) => sum + (a.costPercent ?? a.percent), 0));
  // No capacity means assigned hours cannot be charged, so the project gets nothing that month.
  const costOverride = employee.costMonthly?.[month];
  // A month with its own cost allocation charges salary by those shares; otherwise cost follows the capacity allocation.
  const charges = costOverride
    ? Object.entries(costOverride).filter(([, percent]) => percent > 0).map(([project, percent]) => ({ id: `cost-${month}-${project}`, project, role: employee.role, percent, from: month, until: month, amount: Math.round(salary * percent / 100 * 100) / 100 }))
    : allocations.filter((a) => (a.costPercent ?? a.percent) > 0).map((a) => { const share = a.costPercent ?? a.percent; return { ...a, percent: share, amount: capacity > 0 || a.costPercent !== undefined ? Math.round(salary * share / costDenominator * 100) / 100 : 0 }; });
  const projectCost = Math.min(salary, charges.reduce((sum, a) => sum + a.amount, 0));
  // Leave and business trips/training reduce the hours available this month.
  const workingDays = override.workingDays ?? WORKING_DAYS_PER_MONTH;
  const hoursPerDay = override.hoursPerDay ?? (workingDays > 0 ? capacity / workingDays : 0);
  const absenceDays = (from: string, until: string) => {
    if (!override.workingWeekdays) return overlapDays(from, until, month);
    const date = new Date(`${from.slice(0, 10)}T00:00:00Z`); let days = 0;
    while (date.toISOString().slice(0, 10) <= until.slice(0, 10)) {
      const day = date.toISOString().slice(0, 10);
      if (day.startsWith(month) && override.workingWeekdays.includes(date.getUTCDay()) && !override.holidays?.includes(day)) days++;
      date.setUTCDate(date.getUTCDate() + 1);
    }
    return days;
  };
  const absentDays = Math.min(workingDays,
    employee.leave.reduce((sum, l) => sum + (l.hours != null ? (l.from.startsWith(month) ? l.hours / (override.hoursPerDay ?? 8) : 0) : absenceDays(l.from, l.until)), 0)
    + employee.trips.reduce((sum, t) => sum + absenceDays(t.from, t.until), 0));
  const availableCapacity = workingDays > 0 ? Math.round(capacity * (workingDays - absentDays) / workingDays * 10) / 10 : 0;
  const allocatedHours = (capacity > 0 ? capacity : (employee.capacity || 0)) * utilization / 100;
  const effectiveUtilization = availableCapacity > 0 ? Math.round(allocatedHours / availableCapacity * 100) : (allocatedHours > 0 ? 999 : 0);
  const availableDays = hoursPerDay > 0 ? Math.round(availableCapacity / hoursPerDay * 100) / 100 : 0;
  return { salary, capacity, hoursPerDay, availableDays, workingDays, allocations, charges, projectCost, overhead: Math.max(0, salary - projectCost), utilization, allocatedHours, absentDays, availableCapacity, effectiveUtilization, noCapacityWithHours: capacity <= 0 && allocatedHours > 0 };
}

/** Leave days taken in the year (partial leave counts as hours / 8) against the annual entitlement. */
export function vacationBalance(employee: Employee, year: string) {
  const used = Math.round(employee.leave.filter((l) => l.from.startsWith(year)).reduce((sum, l) => sum + (l.hours != null ? l.hours / 8 : l.days), 0) * 100) / 100;
  return { entitlement: employee.vacationEntitlement, used, remaining: Math.round((employee.vacationEntitlement - used) * 100) / 100 };
}

/**
 * Mean monthly utilization across a year, averaged only over the months the employee
 * was already hired — months before joining are not idle time, they are not employment.
 * Months with zero capacity but assigned hours are excluded too: utilization cannot be
 * measured against a missing capacity, and the 999 sentinel would skew the average.
 */
export function averageUtilization(employee: Employee, year: string) {
  const months = Array.from({ length: 12 }, (_, i) => `${year}-${String(i + 1).padStart(2, "0")}`);
  const active = months.filter((m) => m >= employee.joinedOn.slice(0, 7));
  const measurable = active.map((m) => employeeMonth(employee, m)).filter((v) => !v.noCapacityWithHours);
  if (!measurable.length) return 0;
  return Math.round(measurable.reduce((sum, v) => sum + v.effectiveUtilization, 0) / measurable.length);
}

/** Projects the employee is allocated to in a "YYYY-MM" month, one row per project with its summed allocation %. */
export function monthlyProjectAllocations(employee: Employee, month: string) {
  const byProject = new Map<string, number>();
  for (const a of employeeMonth(employee, month).allocations) byProject.set(a.project, (byProject.get(a.project) ?? 0) + a.percent);
  const projects = Array.from(byProject, ([project, percent]) => ({ project, percent }));
  return { projects, total: projects.reduce((sum, p) => sum + p.percent, 0) };
}

/**
 * Cost allocation of a "YYYY-MM" month: the share of salary charged to each project.
 * By default it is linked to the capacity allocation; a month edited in the profile keeps its own shares (total at most 100%).
 */
export function monthlyCostAllocations(employee: Employee, month: string) {
  const own = employee.costMonthly?.[month];
  const values = employeeMonth(employee, month);
  const byProject = new Map<string, number>();
  for (const a of values.allocations) byProject.set(a.project, (byProject.get(a.project) ?? 0) + (a.costPercent ?? a.percent));
  // Linked means every share still follows its capacity percent.
  const linked = !own && values.allocations.every((a) => a.costPercent === undefined || a.costPercent === a.percent);
  const source = own ? Object.entries(own).map(([project, percent]) => ({ project, percent })) : Array.from(byProject, ([project, percent]) => ({ project, percent }));
  const total = source.reduce((sum, p) => sum + p.percent, 0);
  // Linked months over 100% capacity are scaled down so salary is never charged twice.
  const scale = !own && total > 100 ? 100 / total : 1;
  const projects = source.filter((p) => p.percent > 0).map((p) => { const percent = Math.round(p.percent * scale * 100) / 100; return { project: p.project, percent, amount: Math.round(values.salary * percent / 100 * 100) / 100 }; });
  return { linked, projects, total: Math.round(projects.reduce((sum, p) => sum + p.percent, 0) * 100) / 100, amount: projects.reduce((sum, p) => sum + p.amount, 0), salary: values.salary };
}
