import { test } from "node:test";
import assert from "node:assert/strict";
import { applyApprovedCost, costApprovalAmount, type CostApproval } from "./cost-approvals";
import { applyDirectAllocation, editMonthlyProjectAllocations } from "./direct-allocation";
import { monthlyCostAllocations } from "./employee-finance";
import { SEED_EMPLOYEES } from "./employees-store";

const base = { ...SEED_EMPLOYEES[0], allocations: [], costMonthly: undefined, joinedOn: "2020-01-01" };
const approval: CostApproval = { id: "a", requestId: "R1", employeeId: base.id, employeeName: base.name, project: "P", from: "2030-01-01", until: "2030-03-31", percent: 40, status: "Pending", submittedBy: "Resources", submittedOn: "2029-12-01" };

test("fulfilled cost is charged only after approval", () => {
  const placed = applyDirectAllocation(base, { project: "P", employeeId: base.id, from: "2030-01-01", until: "2030-03-31", percent: 60, costPercent: 0 }, "R1");
  assert.equal(monthlyCostAllocations(placed, "2030-02").total, 0);
  const approved = applyApprovedCost(placed, approval);
  assert.equal(monthlyCostAllocations(approved, "2030-02").total, 40);
  assert.equal(costApprovalAmount(base, approval), Math.round(3 * base.salary * 0.4 * 100) / 100);
});

test("editing capacity never moves cost", () => {
  const placed = applyDirectAllocation(base, { project: "P", employeeId: base.id, from: "2030-01-01", until: "2030-03-31", percent: 60 }, "R1");
  const edited = editMonthlyProjectAllocations(placed, "2030-02", { P: 20 });
  assert.equal(monthlyCostAllocations(edited, "2030-02").total, 60);
});
