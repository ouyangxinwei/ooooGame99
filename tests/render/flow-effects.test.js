import test from "node:test";
import assert from "node:assert/strict";
import { createFlowEffects } from "../../game/render/flow-effects.js";
import { loadGameData } from "../fixtures/game-data.js";

const A04 = loadGameData().areas["CH01-A04"];
const branch = A04.decor.find((item) => item.kind === "water" && item.appearMs);
const waste = A04.decor.find((item) => item.leaveMs);
const [flow] = A04.refusalFlows;

test("water let in by an event fills its channel from its end; loaded from a save it is simply there", () => {
  let now = 1000;
  const effects = createFlowEffects(() => now);
  assert.equal(effects.getAppearing(branch, now), branch);
  effects.handleEvents([{ type: "flag.set", context: { flagId: branch.showWhenFlag } }]);
  assert.equal(effects.getAppearing(branch, now).w, 0);
  now += branch.appearDelayMs;
  assert.equal(effects.getAppearing(branch, now).w, 0, "the parts move first");
  now += branch.appearMs / 2;
  const half = effects.getAppearing(branch, now);
  assert.deepEqual([half.x, half.w], [branch.x, branch.w / 2]);
  assert.equal(effects.getAppearing(branch, now + branch.appearMs).w, branch.w);
  assert.equal(effects.getAppearing({ showWhenFlag: branch.showWhenFlag, appearMs: 1000 }, 1500).alpha, 0.5, "without a side it fades in");
});

test("the water of the old way runs out downstream once, and is just gone after a load", () => {
  let now = 0;
  const effects = createFlowEffects(() => now);
  assert.equal(effects.getLeaving(waste, now), null);
  assert.equal(effects.getSince(waste.hideWhenFlag, now), Infinity);
  effects.handleEvents([{ type: "flag.set", context: { flagId: waste.hideWhenFlag } }]);
  now += waste.leaveMs / 2;
  const rest = effects.getLeaving(waste, now);
  assert.deepEqual([rest.y + rest.h, rest.h], [waste.y + waste.h, waste.h / 2], "its lower end stays longest");
  assert.equal(effects.getLeaving(waste, waste.leaveMs), null);
});

test("a refused operation sends water as far as the board and back, and moves its device meanwhile", () => {
  const effects = createFlowEffects(() => 0);
  assert.equal(effects.getRefused(flow, 0), null);
  effects.handleEvents([{ type: "interaction.rejected", context: { eventId: flow.eventId, reason: "too_far" } }]);
  assert.equal(effects.getRefused(flow, 1), null, "only when a condition was missing");
  effects.handleEvents([{ type: "interaction.rejected", context: { eventId: flow.eventId, reason: "precondition" } }]);
  const widths = [0, 0.2, 0.45, 0.8].map((p) => effects.getRefused(flow, p * flow.ms).w);
  assert.ok(widths[0] === 0 && widths[1] > 0 && widths[2] === flow.w && widths[3] < flow.w, String(widths));
  assert.equal(effects.getRefused(flow, flow.ms), null);
  assert.equal(effects.isRefusing(flow.eventId, A04.refusalFlows, 100), true);
  assert.equal(effects.isRefusing(flow.eventId, A04.refusalFlows, flow.ms), false);
  assert.equal(effects.isRefusing("CH01-E005", A04.refusalFlows, 100), false);
});
