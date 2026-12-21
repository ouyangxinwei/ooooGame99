import test from "node:test";
import assert from "node:assert/strict";
import { createC01ReferenceModel } from "./c01-reference-model.mjs";

const make = () => createC01ReferenceModel({ sceneId: "scene-A", areaId: "plate-A" });
const enter = (model, extra = {}) => model.dispatch({ type: "ENTER", sceneId: "scene-A", areaId: "plate-A", actorId: "player-1", actorType: "player", ...extra });
const exit = (model, extra = {}) => model.dispatch({ type: "EXIT", sceneId: "scene-A", areaId: "plate-A", actorId: "player-1", ...extra });
const state = (model, expected) => assert.deepEqual(model.snapshot(), expected);
const initial = { sceneId: "scene-A", sceneActive: true, occupantIds: [], plateActive: false, gateTarget: "CLOSED" };

test("T01 valid player entry activates plate and opens gate", () => {
  const m = make(); enter(m);
  state(m, { ...initial, occupantIds: ["player-1"], plateActive: true, gateTarget: "OPEN" });
  assert.equal(m.emitted().length, 2);
});
test("T02 player exit deactivates plate and closes gate", () => {
  const m = make(); enter(m); exit(m);
  state(m, initial); assert.equal(m.emitted().length, 4);
});
test("T03 duplicate enter is idempotent", () => {
  const m = make(); enter(m); enter(m);
  state(m, { ...initial, occupantIds: ["player-1"], plateActive: true, gateTarget: "OPEN" });
  assert.equal(m.emitted().length, 2);
});
test("T04 duplicate exit is ignored", () => {
  const m = make(); enter(m); exit(m); exit(m);
  state(m, initial); assert.equal(m.emitted().length, 4);
  assert.ok(m.diagnostics().includes("UNKNOWN_ACTOR_EXIT"));
});
test("T05 non-player entry is ignored", () => {
  const m = make(); enter(m, { actorId: "crate-1", actorType: "crate" });
  state(m, initial); assert.ok(m.diagnostics().includes("INVALID_ACTOR"));
});
test("T06 unknown actor exit does not remove current player", () => {
  const m = make(); enter(m); exit(m, { actorId: "other-actor" });
  assert.deepEqual(m.snapshot().occupantIds, ["player-1"]);
  assert.equal(m.snapshot().gateTarget, "OPEN");
});
test("T07 rapid enter then exit preserves event order and final state", () => {
  const m = make(); enter(m); exit(m);
  assert.deepEqual(m.emitted().map((e) => e.type), ["PLATE_ACTIVATED", "GATE_TARGET_CHANGED", "PLATE_DEACTIVATED", "GATE_TARGET_CHANGED"]);
  state(m, initial);
});
test("T08 invalidated player is removed and gate closes", () => {
  const m = make(); enter(m); m.dispatch({ type: "INVALIDATED", sceneId: "scene-A", actorId: "player-1" });
  state(m, initial); assert.equal(m.emitted().length, 4);
});
test("T09 other area enter and exit events do not affect this plate", () => {
  const m = make(); enter(m);
  m.dispatch({ type: "ENTER", sceneId: "scene-A", areaId: "other-area", actorId: "player-2", actorType: "player" });
  m.dispatch({ type: "EXIT", sceneId: "scene-A", areaId: "other-area", actorId: "player-1" });
  assert.deepEqual(m.snapshot().occupantIds, ["player-1"]);
  assert.equal(m.snapshot().gateTarget, "OPEN");
  assert.equal(m.diagnostics().filter((d) => d === "WRONG_AREA").length, 2);
});
test("T10 unloading current scene closes event gate and clears temporary state", () => {
  const m = make(); enter(m); m.dispatch({ type: "SCENE_UNLOADED", sceneId: "scene-A" });
  m.dispatch({ type: "ENTER", sceneId: "scene-A", areaId: "plate-A", actorId: "player-1", actorType: "player" });
  assert.deepEqual(m.snapshot(), { ...initial, sceneActive: false });
  assert.ok(m.diagnostics().includes("STALE_SCENE_EVENT"));
});
test("T11 enter-exit-enter-exit sequence maintains invariants after each event", () => {
  const m = make();
  for (const action of [() => enter(m), () => exit(m), () => enter(m), () => exit(m)]) {
    action(); const s = m.snapshot();
    assert.equal(s.plateActive, s.occupantIds.length > 0);
    assert.equal(s.gateTarget, s.plateActive ? "OPEN" : "CLOSED");
  }
});
test("T12 crate and NPC attempts are rejected", () => {
  const m = make(); enter(m, { actorId: "crate-1", actorType: "crate" }); enter(m, { actorId: "npc-1", actorType: "npc" });
  state(m, initial);
});
test("T13 invalidation for unknown actor leaves active player untouched", () => {
  const m = make(); enter(m); m.dispatch({ type: "INVALIDATED", sceneId: "scene-A", actorId: "ghost" });
  assert.deepEqual(m.snapshot().occupantIds, ["player-1"]); assert.equal(m.snapshot().gateTarget, "OPEN");
});
test("T14 late enter, exit and invalidation events from old scene cannot mutate current scene", () => {
  const next = createC01ReferenceModel({ sceneId: "scene-B", areaId: "plate-A" });
  next.dispatch({ type: "ENTER", sceneId: "scene-A", areaId: "plate-A", actorId: "player-1", actorType: "player" });
  next.dispatch({ type: "EXIT", sceneId: "scene-A", areaId: "plate-A", actorId: "player-1" });
  next.dispatch({ type: "INVALIDATED", sceneId: "scene-A", actorId: "player-1" });
  assert.deepEqual(next.snapshot(), { sceneId: "scene-B", sceneActive: true, occupantIds: [], plateActive: false, gateTarget: "CLOSED" });
  assert.equal(next.diagnostics().filter((d) => d === "STALE_SCENE_EVENT").length, 3);
});
test("T15 player can exit and re-enter", () => {
  const m = make(); enter(m); exit(m); enter(m);
  assert.deepEqual(m.snapshot().occupantIds, ["player-1"]); assert.equal(m.snapshot().gateTarget, "OPEN");
  assert.equal(m.emitted().length, 6);
});
test("T16 repeated state-setting emits only actual transitions", () => {
  const m = make(); enter(m); enter(m); exit(m); exit(m);
  assert.equal(m.emitted().filter((e) => e.type === "PLATE_ACTIVATED").length, 1);
  assert.equal(m.emitted().filter((e) => e.type === "PLATE_DEACTIVATED").length, 1);
});
test("T17 fresh scene starts inactive with a closed gate", () => {
  const m = make(); state(m, initial); assert.equal(m.emitted().length, 0);
});
test("T18 dispatch processes events serially in call order", () => {
  const m = make(); enter(m); exit(m);
  assert.deepEqual(m.emitted().map((e) => e.type), ["PLATE_ACTIVATED", "GATE_TARGET_CHANGED", "PLATE_DEACTIVATED", "GATE_TARGET_CHANGED"]);
  state(m, initial);
});
