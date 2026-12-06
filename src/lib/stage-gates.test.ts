import { test } from "node:test";
import assert from "node:assert/strict";
import { completeGateStage, currentStageIndex, stageComplete, stageUnlocked } from "./stage-gates";

const s = (completed: boolean, ...d: boolean[]) => ({ completed, items: d.map((done) => ({ done })) });

test("checking every item does not unlock the next stage before Complete Stage", () => {
  const stages = [s(true, true, true), s(false, true, true), s(false, false)];
  assert.equal(stageUnlocked(stages, 1), true);
  assert.equal(stageUnlocked(stages, 2), false);
});

test("Complete Stage checks every item, commits the stage and unlocks the next one", () => {
  const stages = [s(true, true), s(false, true, false), s(false, false)];
  const completed = completeGateStage(stages, 1);
  assert.deepEqual(completed[1]?.items.map((item) => item.done), [true, true]);
  assert.equal(stageComplete(completed[1]), true);
  assert.equal(stageUnlocked(completed, 2), true);
  assert.equal(completed[2], stages[2]);
});

test("a locked stage cannot be completed", () => {
  const stages = [s(false, true), s(false, false)];
  assert.equal(completeGateStage(stages, 1), stages);
});

test("an empty stage cannot be completed", () => {
  const stages = [s(false)];
  assert.equal(completeGateStage(stages, 0), stages);
  assert.equal(stageComplete(stages[0]), false);
});

test("a completed stage cannot be completed or changed again", () => {
  const stages = [s(true, true)];
  assert.equal(completeGateStage(stages, 0), stages);
});

test("current stage remains the first stage not explicitly completed even at 100% checked", () => {
  assert.equal(currentStageIndex([s(true, true), s(false, true), s(false, false)]), 1);
});
