import { test } from "node:test";
import assert from "node:assert/strict";
import { SEED_EMPLOYEES } from "./employees-store";
import { companyTrips, filterCompanyTrips } from "./company-trips";

const filters = { query: "", projects: [], countries: [], cities: [], years: [] };

test("company Trips includes every employee trip without merging groups from different projects", () => {
  const groups = companyTrips(SEED_EMPLOYEES);
  assert.equal(groups.reduce((sum, group) => sum + group.travelers.length, 0), SEED_EMPLOYEES.reduce((sum, employee) => sum + employee.trips.length, 0));
  assert.equal(filterCompanyTrips(groups, filters).length, groups.length);
  const riyadh = groups.filter((group) => group.trip.groupId === "seed-trip-riyadh");
  assert.ok(riyadh.length > 1);
});

test("company Trips separates project and organization travel", () => {
  const groups = companyTrips(SEED_EMPLOYEES);
  const organization = filterCompanyTrips(groups, { ...filters, tripType: "organization" });
  const project = filterCompanyTrips(groups, { ...filters, tripType: "project" });
  assert.equal(organization.length, 2);
  assert.ok(organization.every((group) => !group.trip.project));
  assert.ok(project.every((group) => Boolean(group.trip.project)));
  assert.equal(organization.find((group) => group.trip.groupId === "org-pmo-summit-2027")?.travelers.length, 2);
});

test("company Trips combines search with project, country, city and year filters", () => {
  const groups = companyTrips(SEED_EMPLOYEES);
  const matching = filterCompanyTrips(groups, { query: "Mei", projects: ["ERP System Upgrade"], countries: ["United Arab Emirates"], cities: ["Dubai"], years: ["2027"] });
  assert.equal(matching.length, 1);
  assert.equal(matching[0]?.trip.id, "trip-erp-cutover-dubai");
  assert.equal(filterCompanyTrips(groups, { ...filters, query: "does not exist" }).length, 0);
});

test("city filter supports multiple choices and combines with country", () => {
  const groups = companyTrips(SEED_EMPLOYEES);
  const dubai = filterCompanyTrips(groups, { ...filters, cities: ["Dubai"] });
  assert.ok(dubai.length > 0);
  assert.ok(dubai.every(({ trip }) => trip.city === "Dubai"));
  const both = filterCompanyTrips(groups, { ...filters, cities: ["Dubai", "Riyadh"] });
  assert.ok(both.length > dubai.length);
  assert.ok(both.every(({ trip }) => ["Dubai", "Riyadh"].includes(trip.city)));
  assert.equal(filterCompanyTrips(groups, { ...filters, cities: ["Dubai"], countries: ["Saudi Arabia"] }).length, 0);
});