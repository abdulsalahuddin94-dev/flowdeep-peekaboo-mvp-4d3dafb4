import { currentUtilization, periodUtilization, type Employee } from "./employees-store";

/** An allocation Resources places directly: project, employee, period and share of capacity. */
export type DirectAllocationInput = { project: string; employeeId: string; from: string; until: string; percent: number };
export type DirectAllocationErrors = Partial<Record<"project" | "employee" | "period" | "percent", string>>;

/** Every step is required; the period must run forwards and the share is a whole 1-100%. */
export function validateDirectAllocation(input: DirectAllocationInput): DirectAllocationErrors {
  const errors: DirectAllocationErrors = {};
  if (!input.project) errors.project = "Select a project.";
  if (!input.employeeId) errors.employee = "Select an employee.";
  if (!input.from || !input.until) errors.period = "Pick start and end dates.";
  else if (input.until < input.from) errors.period = "End date must be after start date.";
  if (!Number.isInteger(input.percent) || input.percent < 1 || input.percent > 100) errors.percent = "Enter an allocation between 1 and 100.";
  return errors;
}

/** Peak utilization across the period before and after adding the allocation; over 100 means over-allocated. */
export function allocationImpact(employee: Pick<Employee, "allocations">, from: string, until: string, percent: number) {
  const before = periodUtilization(employee.allocations, from.slice(0, 7), until.slice(0, 7)).peak;
  return { before, after: before + percent };
}

/** Adds the allocation to the employee. Allocations are bucketed by month, so the period's months are what count. */
export function applyDirectAllocation(employee: Employee, input: DirectAllocationInput, id: string): Employee {
  const allocations = [...employee.allocations, { id, project: input.project, role: employee.role, percent: input.percent, from: input.from.slice(0, 7), until: input.until.slice(0, 7) }];
  return {
    ...employee, allocations, util: currentUtilization(allocations),
    projects: employee.projects.includes(input.project) ? employee.projects : [...employee.projects, input.project],
  };
}
