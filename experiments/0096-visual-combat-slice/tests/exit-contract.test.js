// Coordinate-independent contract tests for the approved north/south exit design.
// Synthetic rectangles are fixtures only; they are NOT proposed production coordinates.
import assert from "node:assert/strict";
import { test } from "node:test";
import { deepFreeze } from "../../../game/core/freeze.js";
import { SLICE_CONFIG } from "../src/data/slice-config.js";
import { MONSTER_AI, createSliceState } from "../src/rules/slice-state.js";
import { stepSlice } from "../src/rules/slice-step.js";

function fixtureConfig() {
  const config = structuredClone(SLICE_CONFIG);
  config.scenes.clearing.exits = [
    { id: "north-main", rect: { x: 100, y: 0, w: 20, h: 20 }, toSceneId: "ruins" },
    { id: "south-main", rect: { x: 100, y: 250, w: 20, h: 20 }, toSceneId: "ruins" },
    { id: "east-legacy", rect: { x: 466, y: 130, w: 14, h: 46 }, toSceneId: "ruins" },
  ];
  return deepFreeze(config);
}

function requestAt(config, x, y) {
  const initial = createSliceState(config, "clearing");
  const state = deepFreeze({
    ...initial,
    player: { ...initial.player, x, y },
    monster: { ...initial.monster, hp: 0, ai: MONSTER_AI.DEAD },
  });
  return stepSlice(state, [], config);
}

test("north and south are separate exit definitions with independent route identities", () => {
  const config = fixtureConfig();
  const exits = config.scenes.clearing.exits;
  const north = exits.find((exit) => exit.id === "north-main");
  const south = exits.find((exit) => exit.id === "south-main");

  assert.ok(north && south, "both approved main exits must be independently addressable");
  assert.notEqual(north, south, "north and south must not share one exit object");
  assert.notEqual(north.id, south.id);
  assert.notEqual(north.rect, south.rect);
  assert.deepEqual([north.toSceneId, south.toSceneId], ["ruins", "ruins"]);

  const northResult = requestAt(config, 110, 10);
  assert.deepEqual(northResult.state.pendingSceneChange, { toSceneId: "ruins" });
  assert.equal(northResult.events.filter((event) => event.type === "scene-change-requested").length, 1);

  const southResult = requestAt(config, 110, 260);
  assert.deepEqual(southResult.state.pendingSceneChange, { toSceneId: "ruins" });
  assert.equal(southResult.events.filter((event) => event.type === "scene-change-requested").length, 1);
});

test("the decorative southwest path has no exit trigger in the contract fixture", () => {
  const config = fixtureConfig();
  const result = requestAt(config, 35, 230);
  assert.equal(result.state.pendingSceneChange, null);
  assert.equal(result.events.some((event) => event.type === "scene-change-requested"), false);
});

test("legacy east exit remains independently addressable in the contract fixture", () => {
  const config = fixtureConfig();
  const legacy = config.scenes.clearing.exits.find((exit) => exit.id === "east-legacy");
  assert.ok(legacy);
  const result = requestAt(config, 470, 150);
  assert.deepEqual(result.state.pendingSceneChange, { toSceneId: "ruins" });
});
