import { test } from "node:test";
import assert from "node:assert/strict";
import { currentStageIndex, stageComplete, stageUnlocked } from "./stage-gates";

const s = (...d: boolean[]) => ({ items: d.map((done) => ({ done })) });

test("a stage cannot be checked before the previous stage is fully done", () => {
  const stages = [s(true, true), s(true, false), s(false)];
  assert.equal(stageUnlocked(stages, 1), true);
  assert.equal(stageUnlocked(stages, 2), false);
});
test("an empty stage is not complete", () => assert.equal(stageComplete(s()), false));
test("current stage is the first incomplete one", () => assert.equal(currentStageIndex([s(true), s(false), s(false)]), 1));
