import test from "node:test";
import assert from "node:assert/strict";
import { replayReferenceCase } from "../../scripts/cross-engine-reference-model.mjs";

test("CASE-03 independently replays Mulberry32 state and values", () => {
  const result = replayReferenceCase("CASE-03", {
    sequences: [{ seed: 42, count: 20 }, { seed: 7, count: 1 }],
    rejectedSeed: 1.5,
  });
  assert.equal(result.seed42.initial.state, 42);
  assert.equal(result.seed42.sequence.length, 20);
  assert.equal(result.seed42.sequence[0].rng.state, (42 + 0x6d2b79f5) >>> 0);
  assert.ok(result.seed42.sequence.every((item) => item.value >= 0 && item.value < 1));
  assert.deepEqual(result.seed7.initial, { seed: 7, state: 7 });
  assert.deepEqual(result.rejectedSeed, {
    accepted: false,
    errorName: "TypeError",
    message: "RNG seed must be an integer, got 1.5",
  });
});

test("CASE-04 independently replays accumulation, backlog drop, reset, and 600 fixed steps", () => {
  const stepMs = 1000 / 60;
  const result = replayReferenceCase("CASE-04", {
    partialAccumulation: { stepMs: 10, maxStepsPerFrame: 5, elapsed: [6, 6] },
    backlogDrop: { stepMs: 10, maxStepsPerFrame: 5, elapsed: [1000, 10] },
    reset: { stepMs: 10, maxStepsPerFrame: 5, actions: [9, "reset", 2] },
    fixedStep: { stepMs, maxStepsPerFrame: 5, count: 600 },
  });
  assert.deepEqual(result.partialAccumulation.map((item) => item.result.steps), [0, 1]);
  assert.deepEqual(result.backlogDrop.map((item) => item.result), [
    { steps: 5, dropped: true },
    { steps: 1, dropped: false },
  ]);
  assert.deepEqual(result.reset.map((item) => item.operation), ["advance", "reset", "advance"]);
  assert.deepEqual(result.reset[2].result, { steps: 0, dropped: false });
  assert.equal(result.fixedStep.length, 600);
  assert.ok(result.fixedStep.every((item) => item.result.steps === 1 && item.result.dropped === false));
});

test("reference model rejects unsupported case IDs rather than silently passing", () => {
  assert.throws(() => replayReferenceCase("CASE-01", {}), /No independent reference model/);
});
