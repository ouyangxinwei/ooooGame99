import test from "node:test";
import assert from "node:assert/strict";
import { FatalError } from "../../game/core/errors.js";
import { deepFreeze } from "../../game/core/freeze.js";
import { AUTOPILOT_PHASE } from "../../game/rules/constants.js";
import { createMoveIntent } from "../../game/rules/intents.js";
import { createInitialState } from "../../game/rules/state.js";
import { stepGame } from "../../game/rules/step.js";
import { loadGameData } from "../fixtures/game-data.js";

const data = loadGameData();
const initial = () => deepFreeze(createInitialState({ data, checkpointId: "CH01-CP01", seed: 1 }));

test("returns a new state and leaves the frozen input untouched", () => {
  const state = initial();
  const before = JSON.stringify(state);
  const { state: next } = stepGame(state, { intents: [createMoveIntent(1, 0)], autopilot: state.autopilot }, data);
  assert.notEqual(next, state);
  assert.equal(JSON.stringify(state), before);
  assert.ok(next.player.x > state.player.x);
  assert.equal(next.player.moving, true);
});

test("intents are applied in order", () => {
  const state = initial();
  const { state: next } = stepGame(
    state,
    { intents: [createMoveIntent(1, 0), createMoveIntent(1, 0)], autopilot: state.autopilot },
    data,
  );
  assert.ok(Math.abs(next.player.x - (60 + 2 * data.config.playerSpeed / 60)) < 1e-9);
});

test("the autopilot state passed in is written into the autopilot partition", () => {
  const state = initial();
  const autopilot = { ...state.autopilot, phase: AUTOPILOT_PHASE.RUNNING };
  const { state: next, events } = stepGame(state, { intents: [], autopilot }, data);
  assert.equal(next.autopilot.phase, AUTOPILOT_PHASE.RUNNING);
  assert.ok(events.some((e) => e.type === "autopilot.phase.changed" && e.context.to === "running"));
});

test("the first step reports entering the area once and completes the opening event CH01-E001", () => {
  const state = initial();
  const first = stepGame(state, { intents: [], autopilot: state.autopilot }, data);
  assert.deepEqual(first.events.map((e) => e.type), ["area.entered", "event.completed"]);
  assert.equal(first.events[1].context.eventId, "CH01-E001");
  assert.deepEqual(first.state.events, { "CH01-E001": { status: "completed" } });
  const second = stepGame(deepFreeze(first.state), { intents: [], autopilot: first.state.autopilot }, data);
  assert.equal(second.events.length, 0);
});

test("an unknown intent type is a FatalError", () => {
  const state = initial();
  assert.throws(
    () => stepGame(state, { intents: [{ type: "teleport" }], autopilot: state.autopilot }, data),
    FatalError,
  );
});

test("missing intents or autopilot input is a FatalError, not a silent default", () => {
  const state = initial();
  assert.throws(() => stepGame(state, { intents: [] }, data), FatalError);
  assert.throws(() => stepGame(state, { autopilot: state.autopilot }, data), FatalError);
});
