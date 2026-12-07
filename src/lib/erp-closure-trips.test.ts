import { test } from "node:test";
import assert from "node:assert/strict";
import { addErpClosureTrips, SEED_EMPLOYEES } from "./employees-store";
import { closureIssues } from "./stage-gates";

test("ERP demo team carries a trip that starts after today", () => {
  const today = "2026-12-07";
  const trips = SEED_EMPLOYEES
    .flatMap((employee) => employee.trips.filter((trip) => trip.project === "ERP System Upgrade"))
    .map((trip) => ({ key: trip.groupId ?? trip.id, city: trip.city, country: trip.country, from: trip.from, until: trip.until }));
  const future = closureIssues([], trips, today).futureTrips;
  assert.equal(future.length, 2);
  assert.deepEqual(future.map((trip) => trip.city).sort(), ["Dubai", "Riyadh"]);
});

test("the ERP trip upgrade runs once and leaves other employees untouched", () => {
  const sara = SEED_EMPLOYEES.find((employee) => employee.id === "EMP-001");
  assert.ok(sara);
  const saved = { ...sara, trips: sara.trips.filter((trip) => trip.id !== "trip-erp-cutover-riyadh"), salary: 12345 };
  const upgraded = addErpClosureTrips(saved);
  assert.equal(upgraded.salary, 12345);
  assert.equal(upgraded.trips.filter((trip) => trip.id === "trip-erp-cutover-riyadh").length, 1);
  assert.deepEqual(addErpClosureTrips(upgraded), upgraded);
  const other = SEED_EMPLOYEES.find((employee) => employee.id === "EMP-002");
  assert.ok(other);
  assert.equal(addErpClosureTrips(other), other);
  const real = { ...saved, demo: false };
  assert.equal(addErpClosureTrips(real), real);
});
