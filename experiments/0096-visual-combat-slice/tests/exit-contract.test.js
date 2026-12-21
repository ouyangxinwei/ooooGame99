// Coordinate-aware tests for the approved north/south exit geometry.
import assert from "node:assert/strict";
import { test } from "node:test";
import { isBodyBlocked } from "../../../game/rules/movement.js";
import { deepFreeze } from "../../../game/core/freeze.js";
import { SLICE_CONFIG } from "../src/data/slice-config.js";
import { MONSTER_AI, createSliceState, sceneArea } from "../src/rules/slice-state.js";
import { stepSlice } from "../src/rules/slice-step.js";

function requestAt(config, x, y) {
  const initial = createSliceState(config, "clearing");
  const state = deepFreeze({
    ...initial,
    player: { ...initial.player, x, y },
    monster: { ...initial.monster, hp: 0, ai: MONSTER_AI.DEAD },
  });
  return stepSlice(state, [], config);
}

test("north and south are separate real exits and each requests ruins", () => {
  const exits = SLICE_CONFIG.scenes.clearing.exits;
  const north = exits.find((exit) => exit.id === "north-main");
  const south = exits.find((exit) => exit.id === "south-main");
  const east = exits.find((exit) => exit.id === "east-legacy");
  assert.ok(north && south && east);
  assert.notEqual(north, south);
  assert.notEqual(north.rect, south.rect);
  assert.deepEqual([north.toSceneId, south.toSceneId, east.toSceneId], ["ruins", "ruins", "ruins"]);
  assert.deepEqual(requestAt(SLICE_CONFIG, 216, 10).state.pendingSceneChange, { toSceneId: "ruins" });
  assert.deepEqual(requestAt(SLICE_CONFIG, 221, 258).state.pendingSceneChange, { toSceneId: "ruins" });
});

test("real top and bottom openings admit the full player body but adjacent wall segments block it", () => {
  const area = sceneArea(SLICE_CONFIG, "clearing");
  const half = SLICE_CONFIG.player.halfSize;
  assert.equal(isBodyBlocked(216, 6, half, area), false);
  assert.equal(isBodyBlocked(195, 6, half, area), true);
  assert.equal(isBodyBlocked(237, 6, half, area), true);
  assert.equal(isBodyBlocked(221, 264, half, area), false);
  assert.equal(isBodyBlocked(195, 264, half, area), true);
  assert.equal(isBodyBlocked(247, 264, half, area), true);
});

test("southwest decorative path does not request a scene change", () => {
  assert.equal(requestAt(SLICE_CONFIG, 35, 230).state.pendingSceneChange, null);
});

test("legacy east exit remains independently available", () => {
  assert.deepEqual(requestAt(SLICE_CONFIG, 470, 150).state.pendingSceneChange, { toSceneId: "ruins" });
});

test("north and south exits cannot be triggered outside their narrow route rectangles", () => {
  assert.equal(requestAt(SLICE_CONFIG, 180, 10).state.pendingSceneChange, null);
  assert.equal(requestAt(SLICE_CONFIG, 260, 258).state.pendingSceneChange, null);
});
