import { test } from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { usePagination } from "../components/TablePagination";
import { filterHeatmapMembers, heatmapCellState as fullCellState, HEATMAP_PAGE_SIZE } from "./resource-heatmap";
/** Percent, capacity flag and tone; the hours are checked separately. */
const heatmapCellState = (...args: Parameters<typeof fullCellState>) => { const { percent, noCapacity, tone } = fullCellState(...args); return { percent, noCapacity, tone }; };
import type { Employee } from "./employees-store";

const members = [
  { name: "Sara Al-Rashid", role: "Project Manager", dept: "PMO" },
  { name: "Mei Chen", role: "Engineer", dept: "Technology" },
  { name: "John Smith", role: "Engineer", dept: "PMO" },
];

test("heatmap pages contain 16 members with the remainder on the last page", () => {
  const items = Array.from({ length: 43 }, (_, id) => ({ id }));
  function Probe({ requestedPage }: { requestedPage: number }) {
    const pagination = usePagination(items, HEATMAP_PAGE_SIZE);
    if (pagination.page !== requestedPage) {
      pagination.setPage(requestedPage);
      return null;
    }
    assert.equal(pagination.pageSize, 16);
    assert.equal(pagination.pageCount, 3);
    assert.equal(pagination.total, 43);
    assert.deepEqual(pagination.pageItems.map((item) => item.id),
      requestedPage === 1 ? Array.from({ length: 16 }, (_, i) => i) : Array.from({ length: 11 }, (_, i) => i + 32));
    return null;
  }
  renderToString(createElement(Probe, { requestedPage: 1 }));
  renderToString(createElement(Probe, { requestedPage: 3 }));
});

test("heatmap search matches member names, not job roles", () => {
  assert.deepEqual(filterHeatmapMembers(members, " mei ", "all", []), [members[1]]);
  assert.deepEqual(filterHeatmapMembers(members, "Engineer", "all", []), []);
});

test("role filter combines with department and name search; no role selection includes all", () => {
  assert.deepEqual(filterHeatmapMembers(members, "", "all", []), members);
  assert.deepEqual(filterHeatmapMembers(members, "", "all", ["Engineer"]), members.slice(1));
  assert.deepEqual(filterHeatmapMembers(members, "john", "PMO", ["Engineer"]), [members[2]]);
  assert.deepEqual(filterHeatmapMembers(members, "mei", "PMO", ["Engineer"]), []);
});
const employee = (over: Partial<Employee>): Employee => ({
  id: "EMP-T1", name: "Test Member", role: "Engineer", dept: "PMO", email: "t@company.com",
  salary: 10000, capacity: 160, util: 0, employmentTypeId: "ET-1", joinedOn: "2020-01-01",
  projects: [], tasks: [], allocations: [], leave: [], trips: [], monthly: {},
  vacationEntitlement: 24, demo: true, ...over,
});

const allocated = (percent: number, from: string, until: string) =>
  [{ id: "a1", project: "Alpha", role: "Engineer", percent, from, until }];

test("a month with assigned hours but zero capacity reads as over allocated", () => {
  const cell = heatmapCellState(
    employee({ monthly: { "2026-02": { capacity: 0 } }, allocations: allocated(100, "2026-02", "2026-02") }),
    "2026-02",
  );
  assert.equal(cell.percent, 100);
  assert.equal(cell.noCapacity, true);
  assert.equal(cell.tone, "over");
});

test("allocation buckets follow the utilization thresholds", () => {
  assert.deepEqual(heatmapCellState(employee({}), "2026-03"), { percent: 0, noCapacity: false, tone: "empty" });
  assert.deepEqual(heatmapCellState(employee({ allocations: allocated(50, "2026-03", "2026-03") }), "2026-03"),
    { percent: 50, noCapacity: false, tone: "under" });
  assert.deepEqual(heatmapCellState(employee({ allocations: allocated(100, "2026-03", "2026-03") }), "2026-03"),
    { percent: 100, noCapacity: false, tone: "full" });
  assert.equal(heatmapCellState(employee({ allocations: allocated(79, "2026-03", "2026-03") }), "2026-03").tone, "under");
  assert.equal(heatmapCellState(employee({ allocations: allocated(80, "2026-03", "2026-03") }), "2026-03").tone, "full");
  assert.equal(heatmapCellState(employee({ allocations: allocated(101, "2026-03", "2026-03") }), "2026-03").tone, "over");
  assert.deepEqual(heatmapCellState(employee({ allocations: allocated(150, "2026-03", "2026-03") }), "2026-03"),
    { percent: 150, noCapacity: false, tone: "over" });
});

test("capacity heatmap never shows more than 100% and the tasks heatmap carries hours", () => {
  const e = employee({ allocations: allocated(150, "2026-03", "2026-03") });
  assert.deepEqual(heatmapCellState(e, "2026-03", "capacity"), { percent: 100, noCapacity: false, tone: "full" });
  assert.equal(fullCellState(e, "2026-03").assignedHours, 240);
});
