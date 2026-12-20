import test from "node:test";
import assert from "node:assert/strict";
import { createStepScheduler } from "../../game/app/step-scheduler.js";
import { STEP_MS } from "../../game/rules/constants.js";

test("one frame of exactly one step yields one step, repeatedly", () => {
  const scheduler = createStepScheduler({ stepMs: STEP_MS, maxStepsPerFrame: 5 });
  for (let i = 0; i < 600; i += 1) {
    assert.equal(scheduler.advance(STEP_MS).steps, 1);
  }
});

test("partial time accumulates across frames", () => {
  const scheduler = createStepScheduler({ stepMs: 10, maxStepsPerFrame: 5 });
  assert.equal(scheduler.advance(6).steps, 0);
  assert.equal(scheduler.advance(6).steps, 1);
});

test("a long frame runs at most maxStepsPerFrame and drops the rest", () => {
  const scheduler = createStepScheduler({ stepMs: 10, maxStepsPerFrame: 5 });
  assert.deepEqual(scheduler.advance(1000), { steps: 5, dropped: true });
  assert.deepEqual(scheduler.advance(10), { steps: 1, dropped: false });
});

test("reset discards accumulated time", () => {
  const scheduler = createStepScheduler({ stepMs: 10, maxStepsPerFrame: 5 });
  scheduler.advance(9);
  scheduler.reset();
  assert.equal(scheduler.advance(2).steps, 0);
});
