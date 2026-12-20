import { test } from "node:test";
import assert from "node:assert/strict";
import { allocationImpact, applyDirectAllocation, validateDirectAllocation } from "./direct-allocation";
import { monthlyProjectAllocations } from "./employee-finance";
import { requestCapacityPercent } from "./projects-store";
import type { Employee } from "./employees-store";

const employee = (over: Partial<Employee> = {}): Employee => ({
  id: "EMP-T1", name: "Test Member", role: "Engineer", dept: "PMO", email: "t@company.com",
  salary: 10000, capacity: 160, util: 0, employmentTypeId: "ET-1", joinedOn: "2020-01-01",
  projects: [], tasks: [], allocations: [], leave: [], trips: [], monthly: {},
  vacationEntitlement: 24, demo: true, ...over,
});
const input = { project: "Alpha", employeeId: "EMP-T1", from: "2026-03-10", until: "2026-05-20", percent: 40 };

test("an allocation needs a project, an employee, a forward period and a 1-100% share", () => {
  assert.deepEqual(validateDirectAllocation(input), {});
  assert.deepEqual(Object.keys(validateDirectAllocation({ project: "", employeeId: "", from: "", until: "", percent: 0 })), ["project", "employee", "period", "percent"]);
  assert.equal(validateDirectAllocation({ ...input, until: "2026-03-01" }).period, "End date must be after start date.");
  assert.ok(validateDirectAllocation({ ...input, percent: 101 }).percent);
  assert.ok(validateDirectAllocation({ ...input, percent: 12.5 }).percent);
});

test("a direct allocation covers every month of its period and adds the project", () => {
  const next = applyDirectAllocation(employee(), input, "A1");
  assert.deepEqual(next.projects, ["Alpha"]);
  assert.deepEqual(["2026-02", "2026-03", "2026-04", "2026-05", "2026-06"].map((m) => monthlyProjectAllocations(next, m).total), [0, 40, 40, 40, 0]);
});

test("impact reports the peak utilization before and after the new allocation", () => {
  const busy = employee({ allocations: [{ id: "a", project: "Beta", role: "Engineer", percent: 70, from: "2026-04", until: "2026-04" }] });
  assert.deepEqual(allocationImpact(busy, "2026-03-10", "2026-05-20", 40), { before: 70, after: 110 });
});

test("monthly project table lists each project once with its summed allocation %", () => {
  const member = employee({ allocations: [
    { id: "a", project: "Alpha", role: "Engineer", percent: 30, from: "2026-03", until: "2026-04" },
    { id: "b", project: "Alpha", role: "Engineer", percent: 20, from: "2026-04", until: "2026-04" },
    { id: "c", project: "Beta", role: "Engineer", percent: 50, from: "2026-04", until: "2026-06" },
  ] });
  assert.deepEqual(monthlyProjectAllocations(member, "2026-04"), { projects: [{ project: "Alpha", percent: 50 }, { project: "Beta", percent: 50 }], total: 100 });
  assert.deepEqual(monthlyProjectAllocations(member, "2026-01"), { projects: [], total: 0 });
});

test("a role request uses its capacity percentage, falling back to Full time 100% / Part time 50%", () => {
  assert.equal(requestCapacityPercent({ capacityPercent: 30, employment: "Full time", fte: 1 }), 30);
  assert.equal(requestCapacityPercent({ employment: "Part time", fte: 0.5 }), 50);
  assert.equal(requestCapacityPercent({ fte: 1 }), 100);
});
