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

import { applyRequestPlacement, editMonthlyProjectAllocations, fulfilledRequestNames, requestCoveredPercent, validatePlacements } from "./direct-allocation";
import type { ResourceRequest } from "./projects-store";
const req: ResourceRequest = { id: "RR-T", project: "Alpha", role: "Engineer", skill: "Mid", fte: 1, from: "2026-03", until: "2026-05", priority: "Medium", status: "Pending", submittedBy: "PM", date: "", notes: "" };
test("schedule reads every fulfilled assignee and legacy single assignments", () => {
  assert.deepEqual(fulfilledRequestNames([{ ...req, status: "Fulfilled", assignees: ["Ann", "Bob"] }, { ...req, status: "Fulfilled", assignedTo: "Cam" }, { ...req, status: "Pending", assignees: ["Waiting"] }]), ["Ann", "Bob", "Cam"]);
});

test("a one-person request can be shared by two people at 50%", () => {
  const rows = ["Ann", "Bob"].map((name) => ({ name, percent: 50, from: "2026-03-10", until: "2026-05-20" }));
  const pool = rows.map((r) => employee({ name: r.name }));
  assert.equal(validatePlacements(rows, req, pool), "");
  const placed = rows.map((r, i) => applyRequestPlacement(pool[i], req, r));
  assert.deepEqual(placed.map((p) => monthlyProjectAllocations(p, "2026-04").total), [50, 50]);
  assert.deepEqual(placed.map((p) => p.projects), [["Alpha"], ["Alpha"]]);
});

test("three employees at 33% and smaller gaps may be confirmed without enforcing 100%", () => {
  const rows = ["Ann", "Bob", "Cam"].map((name) => ({ name, percent: 33, from: "2026-03-01", until: "2026-05-31" }));
  assert.equal(validatePlacements(rows, req, rows.map((r) => employee({ name: r.name }))), "");
  assert.equal(validatePlacements([rows[0]], req, [employee({ name: "Ann" })]), "");
});

test("individual periods and shares feed actual request coverage", () => {
  const shared = { ...req, assignees: ["Ann", "Bob"], placements: { Ann: { percent: 40, from: "2026-03-01", until: "2026-05-31" }, Bob: { percent: 50, from: "2026-04-01", until: "2026-04-30" } } };
  assert.equal(requestCoveredPercent(shared), 40);
  const next = applyRequestPlacement(employee({ name: "Bob" }), req, { name: "Bob", ...shared.placements.Bob });
  assert.deepEqual(["2026-03", "2026-04", "2026-05"].map((m) => monthlyProjectAllocations(next, m).total), [0, 50, 0]);
});

test("fulfillment rejects invalid percentages, duplicate employees and backwards periods", () => {
  const row = { name: "Ann", percent: 50, from: "2026-03-01", until: "2026-05-31" };
  const pool = [employee({ name: "Ann" })];
  assert.ok(validatePlacements([{ ...row, percent: 0 }], req, pool));
  assert.ok(validatePlacements([{ ...row, until: "2026-01-01" }], req, pool));
  assert.ok(validatePlacements([row, row], req, pool));
});

test("editing project percentages only changes the selected month and keeps task identities", () => {
  const member = employee({ allocations: [
    { id: "a", project: "Alpha", role: "Engineer", percent: 30, from: "2026-01", until: "2026-12", task: "Build" },
    { id: "b", project: "Alpha", role: "Engineer", percent: 20, from: "2026-01", until: "2026-12" },
    { id: "c", project: "Beta", role: "Engineer", percent: 50, from: "2026-01", until: "2026-12" },
  ] });
  const next = editMonthlyProjectAllocations(member, "2026-04", { Alpha: 33, Beta: 50 });
  assert.deepEqual(["2026-03", "2026-04", "2026-05"].map((m) => monthlyProjectAllocations(next, m).total), [100, 83, 100]);
  assert.equal(next.allocations.find((a) => a.id === "a" && a.from === "2026-04")?.task, "Build");
  const again = editMonthlyProjectAllocations(next, "2026-04", { Alpha: 0, Beta: 40 });
  assert.deepEqual(["2026-03", "2026-04", "2026-05"].map((m) => monthlyProjectAllocations(again, m).total), [100, 40, 100]);
  assert.throws(() => editMonthlyProjectAllocations(member, "2026-04", { Alpha: 101 }));
});

test("capacity and cost are set together and each capped at 100%", async () => {
  const { applyDirectAllocation: apply } = await import("./direct-allocation");
  const { monthlyCostAllocations, monthlyProjectAllocations } = await import("./employee-finance");
  const { SEED_EMPLOYEES } = await import("./employees-store");
  const base = { ...SEED_EMPLOYEES[0], allocations: [], costMonthly: undefined, joinedOn: "2020-01-01" };
  const withCapacityOnly = apply(base, { project: "P", employeeId: base.id, from: "2030-01-01", until: "2030-01-31", percent: 50, costPercent: 0 }, "x");
  assert.equal(monthlyProjectAllocations(withCapacityOnly, "2030-01").total, 50);
  assert.equal(monthlyCostAllocations(withCapacityOnly, "2030-01").total, 0);
  const withCostOnly = apply(withCapacityOnly, { project: "Q", employeeId: base.id, from: "2030-01-01", until: "2030-01-31", percent: 0, costPercent: 100 }, "y");
  assert.equal(monthlyProjectAllocations(withCostOnly, "2030-01").total, 50);
  assert.deepEqual(monthlyCostAllocations(withCostOnly, "2030-01").projects.map((p) => [p.project, p.percent]), [["Q", 100]]);
});
