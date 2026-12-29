import { test } from "node:test";
import { strict as assert } from "node:assert";
import { employeeMonth, vacationBalance, averageUtilization, capacityOverrideMonths } from "./employee-finance";
import type { Employee } from "./employees-store";
const employee: Employee = { id: "test", name: "Test", role: "Engineer", dept: "IT", email: "test@example.com", salary: 10000, capacity: 160, util: 60, employmentTypeId: "ET-1", joinedOn: "2026-01-01", projects: ["A"], tasks: [], allocations: [{ id: "a", project: "A", role: "Engineer", percent: 60, from: "2026-02", until: "2026-03" }], leave: [], trips: [], monthly: {}, vacationEntitlement: 24, demo: false };
test("monthly salary shows its project charge and unassigned balance", () => { const m = employeeMonth(employee, "2026-02"); assert.equal(m.salary, 10000); assert.equal(m.charges[0]?.amount, 6000); assert.equal(m.overhead, 4000); });
test("allocation only contributes within its assigned period", () => { assert.equal(employeeMonth(employee, "2026-04").projectCost, 0); });
test("over-allocation cannot charge more than the monthly salary", () => { const m = employeeMonth({ ...employee, allocations: [{ ...employee.allocations[0], id: "b", project: "B", role: "Engineer", percent: 150, from: "2026-02", until: "2026-03" }] }, "2026-02"); assert.equal(m.projectCost, 10000); assert.equal(m.utilization, 150); });
test("leave days and partial hours in the year reduce the vacation balance", () => { assert.deepEqual(vacationBalance({ ...employee, leave: [{ id: "1", type: "Leave", from: "2026-07-01", until: "2026-07-05", days: 5 }, { id: "2", type: "Partial", from: "2026-08-03", until: "2026-08-03", days: 0.5, hours: 4 }, { id: "3", type: "Leave", from: "2025-12-01", until: "2025-12-05", days: 5 }] }, "2026"), { entitlement: 24, used: 5.5, remaining: 18.5 }); });
test("a per-month plan override replaces the base salary and capacity for that month only", () => {
  const e = { ...employee, monthly: { "2026-02": { salary: 12000, capacity: 80 } } };
  const overridden = employeeMonth(e, "2026-02");
  assert.equal(overridden.salary, 12000);
  assert.equal(overridden.capacity, 80);
  const plain = employeeMonth(e, "2026-03");
  assert.equal(plain.salary, 10000);
  assert.equal(plain.capacity, 160);
});
test("leave and business trips reduce the available capacity of their month", () => {
  const e = { ...employee,
    leave: [{ id: "1", type: "Leave" as const, from: "2026-02-02", until: "2026-02-06", days: 5 }],
    trips: [{ id: "t1", country: "Saudi Arabia", city: "Riyadh", from: "2026-02-09", until: "2026-02-10", workFrom: "2026-02-09", workUntil: "2026-02-10", days: 2, ticketsCost: 0, visaCost: 0, perDiemCost: 0 }] };
  const m = employeeMonth(e, "2026-02");
  assert.equal(m.absentDays, 7);
  assert.equal(m.availableCapacity, Math.round(160 * 15 / 22 * 10) / 10);
  // 60% of 160h = 96h against ~109.1h available → 88% effective, not 60%.
  assert.equal(m.allocatedHours, 96);
  assert.equal(m.effectiveUtilization, 88);
  assert.equal(employeeMonth(e, "2026-03").absentDays, 0);
});
test("effective utilization flags over-utilization when assigned hours exceed available capacity", () => {
  const e = { ...employee, allocations: [{ ...employee.allocations[0], percent: 120 }] };
  assert.equal(employeeMonth(e, "2026-02").effectiveUtilization, 120);
});

test("partial leave hours reduce capacity by hours / 8 of a day", () => {
  const m = employeeMonth({ ...employee, leave: [{ id: "p", type: "Partial", from: "2026-02-10", until: "2026-02-10", days: 0.5, hours: 4 }] }, "2026-02");
  assert.equal(m.absentDays, 0.5);
});

test("average utilization is the mean of the year's months, idle months included", () => {
  // 60% for Feb and Mar only: (60 + 60) / 12 months.
  assert.equal(averageUtilization(employee, "2026"), 10);
});

test("average utilization ignores months before the employee was hired", () => {
  const late = { ...employee, joinedOn: "2026-11-01", allocations: [{ ...employee.allocations[0], from: "2026-11", until: "2026-12" }] };
  assert.equal(averageUtilization(late, "2026"), 60);
});

test("average utilization excludes months with assigned hours but no capacity", () => {
  const e = { ...employee, monthly: { "2026-02": { capacity: 0 } } };
  // Feb has 60% allocation against zero capacity (999 sentinel); without the exclusion the average would be ~83.
  assert.equal(averageUtilization(e, "2026"), 5);
});

test("bulk capacity confirmation is limited to months with an existing capacity override", () => {
  const e = { ...employee, monthly: { "2026-11": { capacity: 140 }, "2026-12": { salary: 12000 }, "2027-01": { capacity: 160 } } };
  assert.deepEqual(capacityOverrideMonths(e, "2026-11", 4), ["2026-11", "2027-01"]);
});

test("base capacity alone does not require overwrite confirmation", () => {
  assert.deepEqual(capacityOverrideMonths(employee, "2027-01", 12), []);
});

test("salary distribution follows the selected month and its salary override", () => {
  const e = { ...employee, monthly: { "2026-02": { salary: 12000 } } };
  assert.equal(employeeMonth(e, "2026-02").charges[0]?.amount, 7200);
  assert.equal(employeeMonth(e, "2026-02").overhead, 4800);
  assert.equal(employeeMonth(e, "2026-03").charges[0]?.amount, 6000);
  assert.equal(employeeMonth(e, "2026-03").overhead, 4000);
});

test("cost allocation is linked to capacity until a month gets its own shares", async () => {
  const { monthlyCostAllocations } = await import("./employee-finance");
  const linked = monthlyCostAllocations(employee, "2026-02");
  assert.equal(linked.linked, true);
  assert.deepEqual(linked.projects, [{ project: "A", percent: 60, amount: 6000 }]);
  const own = monthlyCostAllocations({ ...employee, costMonthly: { "2026-02": { A: 30, B: 70 } } }, "2026-02");
  assert.equal(own.linked, false);
  assert.equal(own.total, 100);
  assert.equal(employeeMonth({ ...employee, costMonthly: { "2026-02": { A: 30, B: 70 } } }, "2026-02").projectCost, 10000);
});
