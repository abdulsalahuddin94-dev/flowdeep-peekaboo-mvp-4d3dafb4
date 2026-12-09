import { test } from "node:test";
import assert from "node:assert/strict";
import { addMeiCalendarExamples, addEmployeeOvertimeExamples, addMeiProjectExamples, addOrganizationTripExamples, SEED_EMPLOYEES } from "./employees-store";
import { workCalendars, projects } from "./mock-data";

test("Mei has leave, a trip and a holiday in November 2026", () => {
  const mei = SEED_EMPLOYEES.find((employee) => employee.id === "EMP-003");
  assert.ok(mei);
  assert.equal(mei.leave.find((leave) => leave.id === "leave-mei-november")?.from, "2026-11-10");
  assert.equal(mei.leave.find((leave) => leave.id === "leave-mei-november-partial")?.hours, 2);
  assert.equal(mei.trips.find((trip) => trip.from === "2026-11-01")?.until, "2026-11-07");
  assert.equal(workCalendars.find((calendar) => calendar.id === mei.calendarId)?.holidays[0]?.date, "2026-11-26");
});

test("saved demo examples upgrade once without duplicating leave or changing other employees", () => {
  const mei = SEED_EMPLOYEES.find((employee) => employee.id === "EMP-003");
  const other = SEED_EMPLOYEES.find((employee) => employee.id === "EMP-001");
  assert.ok(mei);
  assert.ok(other);
  const saved = { ...mei, calendarId: "cal-eg", leave: [], salary: 12345 };
  const upgraded = addMeiCalendarExamples(saved);
  assert.equal(upgraded.salary, 12345);
  assert.equal(upgraded.calendarId, "cal-mei-demo");
  assert.equal(upgraded.leave.length, 2);
  assert.deepEqual(addMeiCalendarExamples(upgraded), upgraded);
  assert.equal(addMeiCalendarExamples(other), other);
  const real = { ...saved, demo: false };
  assert.equal(addMeiCalendarExamples(real), real);
});

test("Mei demo has four assigned projects with exactly two in progress", () => {
  const mei = SEED_EMPLOYEES.find((employee) => employee.id === "EMP-003");
  assert.ok(mei);
  assert.equal(mei.projects.length, 4);
  const inProgress = projects.filter((project) => mei.projects.includes(project.name) && project.stage !== "Initiation" && project.stage !== "Closure" && project.progress < 100);
  assert.equal(inProgress.length, 2);
  const upgraded = addMeiProjectExamples({ ...mei, projects: mei.projects.slice(0, 2) });
  assert.equal(upgraded.projects.length, 4);
  assert.deepEqual(addMeiProjectExamples(upgraded), upgraded);
});

test("organization trip demo has no project and upgrades without duplicates", () => {
  const mei = SEED_EMPLOYEES.find((employee) => employee.id === "EMP-003");
  assert.ok(mei);
  const trip = mei.trips.find((item) => item.groupId === "org-pmo-summit-2027");
  assert.ok(trip);
  assert.equal(trip.project, undefined);
  const saved = { ...mei, trips: mei.trips.filter((item) => item.groupId !== "org-pmo-summit-2027") };
  const upgraded = addOrganizationTripExamples(saved);
  assert.equal(upgraded.trips.filter((item) => item.groupId === "org-pmo-summit-2027").length, 1);
  assert.deepEqual(addOrganizationTripExamples(upgraded), upgraded);
});

test("overtime demo preserves existing records and financial plans", () => {
  const mei = SEED_EMPLOYEES.find((employee) => employee.id === "EMP-003");
  assert.ok(mei);
  const existing = { id: "custom-overtime", date: "2026-12-01", hours: 6, remark: "User record" };
  const saved = { ...mei, overtime: [existing] };
  const upgraded = addEmployeeOvertimeExamples(saved);
  assert.equal(upgraded.overtime?.length, 6);
  assert.deepEqual(upgraded.overtime?.[0], existing);
  assert.equal(upgraded.salary, saved.salary);
  assert.equal(upgraded.capacity, saved.capacity);
  assert.deepEqual(upgraded.monthly, saved.monthly);
  assert.deepEqual(addEmployeeOvertimeExamples(upgraded), upgraded);
  assert.equal(addEmployeeOvertimeExamples({ ...saved, demo: false }).overtime?.length, 1);
  assert.equal(addEmployeeOvertimeExamples({ ...saved, deleted: true }).overtime?.length, 1);
});