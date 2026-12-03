import { test } from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToString } from "react-dom/server";
import { usePagination } from "../components/TablePagination";
import { filterHeatmapMembers, HEATMAP_PAGE_SIZE } from "./resource-heatmap";

const members = [
  { name: "Sara Al-Rashid", role: "Project Manager", dept: "PMO" },
  { name: "Mei Chen", role: "Engineer", dept: "Technology" },
  { name: "John Smith", role: "Engineer", dept: "PMO" },
];

test("heatmap pages contain 20 members with the remainder on the last page", () => {
  const items = Array.from({ length: 43 }, (_, id) => ({ id }));
  function Probe({ requestedPage }: { requestedPage: number }) {
    const pagination = usePagination(items, HEATMAP_PAGE_SIZE);
    if (pagination.page !== requestedPage) {
      pagination.setPage(requestedPage);
      return null;
    }
    assert.equal(pagination.pageSize, 20);
    assert.equal(pagination.pageCount, 3);
    assert.equal(pagination.total, 43);
    assert.deepEqual(pagination.pageItems.map((item) => item.id),
      requestedPage === 1 ? Array.from({ length: 20 }, (_, i) => i) : [40, 41, 42]);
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