import { test } from "node:test";
import assert from "node:assert/strict";
import { completeGateStage, currentStageIndex, stageComplete, stageUnlocked, closureIssues, editGateChecklistItem, deleteGateChecklistItem, canCompleteSavedGate } from "./stage-gates";

test("Complete stage is disabled after an edit and enabled after Save", () => {
  const saved = [{ task: "Original", role: "John Smith", done: false }];
  const draft = editGateChecklistItem(saved, 0, "Updated", "Laila Hassan");
  assert.equal(canCompleteSavedGate(true, draft.length, JSON.stringify(draft) !== JSON.stringify(saved)), false);
  assert.equal(canCompleteSavedGate(true, draft.length, false), true);
});

test("Complete stage is disabled after deletion until the deletion is saved", () => {
  const saved = ["First", "Second"];
  const draft = deleteGateChecklistItem(saved, 0, 0).items;
  assert.equal(canCompleteSavedGate(true, draft.length, JSON.stringify(draft) !== JSON.stringify(saved)), false);
  assert.equal(canCompleteSavedGate(true, draft.length, false), true);
});

test("in-progress composer changes, empty and read-only stages cannot complete", () => {
  assert.equal(canCompleteSavedGate(true, 2, true), false);
  assert.equal(canCompleteSavedGate(true, 0, false), false);
  assert.equal(canCompleteSavedGate(false, 2, false), false);
});

test("composer edit updates the checklist name and assignee together, preserving completion", () => {
  const items = [{ task: "Original", role: "John Smith", done: true }, { task: "Other", role: "", done: false }];
  const edited = editGateChecklistItem(items, 0, " Updated item ", "Laila Hassan");
  assert.deepEqual(edited[0], { task: "Updated item", role: "Laila Hassan", done: true });
  assert.equal(edited[1], items[1]);
  assert.equal(items[0]?.task, "Original");
});

test("delete removes draft rows immediately and accumulates the count for Save", () => {
  const original = ["First", "Second", "Third"];
  const first = deleteGateChecklistItem(original, 0, 0);
  assert.deepEqual(first.items, ["Second", "Third"]);
  assert.equal(first.deletedCount, 1);
  const second = deleteGateChecklistItem(first.items, 1, first.deletedCount);
  assert.deepEqual(second.items, ["Second"]);
  assert.equal(second.deletedCount, 2);
  assert.deepEqual(original, ["First", "Second", "Third"]);
});

test("invalid deletion does not inflate the Save confirmation count", () => {
  const items = ["One"];
  assert.deepEqual(deleteGateChecklistItem(items, 1, 0), { items, deletedCount: 0 });
});

const s = (completed: boolean, ...d: boolean[]) => ({ completed, items: d.map((done) => ({ done })) });

test("checking every item does not unlock the next stage before Complete Stage", () => {
  const stages = [s(true, true, true), s(false, true, true), s(false, false)];
  assert.equal(stageUnlocked(stages, 1), true);
  assert.equal(stageUnlocked(stages, 2), false);
});

test("Complete Stage checks every item, commits the stage and unlocks the next one", () => {
  const stages = [s(true, true), s(false, true, false), s(false, false)];
  const completed = completeGateStage(stages, 1, true);
  assert.deepEqual(completed[1]?.items.map((item) => item.done), [true, true]);
  assert.equal(stageComplete(completed[1]), true);
  assert.equal(stageUnlocked(completed, 2), true);
  assert.equal(completed[2], stages[2]);
});

test("a locked stage cannot be completed", () => {
  const stages = [s(false, true), s(false, false)];
  assert.equal(completeGateStage(stages, 1, true), stages);
});

test("an empty stage cannot be completed", () => {
  const stages = [s(false)];
  assert.equal(completeGateStage(stages, 0, true), stages);
  assert.equal(stageComplete(stages[0]), false);
});

test("a completed stage cannot be completed or changed again", () => {
  const stages = [s(true, true)];
  assert.equal(completeGateStage(stages, 0, true), stages);
});

test("current stage remains the first stage not explicitly completed even at 100% checked", () => {
  assert.equal(currentStageIndex([s(true, true), s(false, true), s(false, false)]), 1);
});

test("requesting or cancelling completion never checks items or unlocks the next stage", () => {
  const stages = [s(false, true, false), s(false, false)];
  assert.equal(completeGateStage(stages, 0), stages);
  assert.equal(completeGateStage(stages, 0, false), stages);
  assert.deepEqual(stages[0]?.items.map((item) => item.done), [true, false]);
  assert.equal(stageComplete(stages[0]), false);
  assert.equal(stageUnlocked(stages, 1), false);
});

test("closure checks list unfinished tasks and trips starting after today", () => {
  const tasks = [
    { name: "A", kind: "task", startDate: "", endDate: "", progress: 100 },
    { name: "B", kind: "task", startDate: "", endDate: "", progress: 40 },
    { name: "C", kind: "Task", startDate: "", endDate: "", progress: 10 },
    { name: "M", kind: "milestone", startDate: "", endDate: "", progress: 0 },
  ];
  const trips = [
    { key: "1", city: "Riyadh", country: "SA", from: "2026-12-07", until: "2026-12-09" },
    { key: "2", city: "Dubai", country: "AE", from: "2026-12-08", until: "2026-12-10" },
  ];
  const r = closureIssues(tasks, trips, "2026-12-07");
  assert.deepEqual(r.openTasks.map((t) => t.name), ["B", "C"]);
  assert.deepEqual(r.futureTrips.map((t) => t.key), ["2"]);
});
