import test from "node:test";
import assert from "node:assert/strict";
import { FatalError } from "../../game/core/errors.js";
import { AUTOPILOT_PHASE } from "../../game/rules/constants.js";
import { createInitialState } from "../../game/rules/state.js";
import { loadGameData } from "../fixtures/game-data.js";

const data = loadGameData();

test("initial state has the eight standard partitions", () => {
  const state = createInitialState({ data, checkpointId: "CH01-CP01", seed: 1 });
  assert.deepEqual(Object.keys(state).sort(), ["autopilot", "events", "flags", "player", "progress", "puzzles", "rng", "world"]);
});

test("initial state is placed at the checkpoint with an idle autopilot", () => {
  const state = createInitialState({ data, checkpointId: "CH01-CP01", seed: 1 });
  assert.equal(state.progress.areaId, "CH01-A01");
  assert.equal(state.progress.checkpointId, "CH01-CP01");
  assert.deepEqual({ x: state.player.x, y: state.player.y }, data.checkpoints["CH01-CP01"].position);
  assert.equal(state.autopilot.phase, AUTOPILOT_PHASE.IDLE);
  assert.equal(state.rng.seed, 1);
});

test("unknown checkpoint is a FatalError", () => {
  assert.throws(() => createInitialState({ data, checkpointId: "CH01-CP99", seed: 1 }), FatalError);
});
