import test from "node:test";
import assert from "node:assert/strict";
import { RULE_EVENT } from "../../game/rules/constants.js";
import { validateGameData } from "../../game/rules/data-check.js";
import { INTENT_TYPE } from "../../game/rules/intents.js";
import { createInitialState } from "../../game/rules/state.js";
import { stepGame } from "../../game/rules/step.js";
import { loadGameData, withChanges } from "../fixtures/game-data.js";

const data = loadGameData();

function stateAt(x, y, checkpointId = "CH01-CP01") {
  const state = createInitialState({ data, checkpointId: "CH01-CP01", seed: 1 });
  return {
    ...state,
    progress: { ...state.progress, enteredAreaId: "CH01-A01", checkpointId },
    player: { ...state.player, x, y },
  };
}

function stepEast(state) {
  return stepGame(state, { intents: [{ type: INTENT_TYPE.MOVE, dx: 1, dy: 0 }], autopilot: state.autopilot }, data);
}

test("entering the plaza trigger makes CH01-CP02 current and returns a saveable checkpoint event", () => {
  const { state, events } = stepEast(stateAt(379, 350));
  assert.equal(state.progress.checkpointId, "CH01-CP02");
  const reached = events.filter((e) => e.type === RULE_EVENT.CHECKPOINT_REACHED);
  assert.deepEqual(reached.map((e) => e.context), [{ checkpointId: "CH01-CP02", areaId: "CH01-A01", saveable: true, checkpointSaveable: true }]);
});

test("a step that ends outside the trigger changes nothing", () => {
  const { state, events } = stepEast(stateAt(370, 350));
  assert.equal(state.progress.checkpointId, "CH01-CP01");
  assert.ok(!events.some((e) => e.type === RULE_EVENT.CHECKPOINT_REACHED));
});

test("staying inside the trigger of the current checkpoint does not trigger again", () => {
  const { state, events } = stepEast(stateAt(382, 350, "CH01-CP02"));
  assert.equal(state.progress.checkpointId, "CH01-CP02");
  assert.ok(!events.some((e) => e.type === RULE_EVENT.CHECKPOINT_REACHED));
});

test("walking into the current checkpoint again reaches it again, once", () => {
  const { state, events } = stepEast(stateAt(379, 350, "CH01-CP02"));
  assert.equal(events.filter((e) => e.type === RULE_EVENT.CHECKPOINT_REACHED).length, 1);
  assert.ok(!stepEast(state).events.some((e) => e.type === RULE_EVENT.CHECKPOINT_REACHED));
});

test("data check: the real route crosses every checkpoint trigger", () => {
  assert.doesNotThrow(() => validateGameData(data));
});

test("data check finds a trigger the autopilot route never crosses", () => {
  const moved = withChanges((copy) => {
    copy.checkpoints["CH01-CP02"].trigger = { x: 380, y: 400, w: 12, h: 32 };
    copy.checkpoints["CH01-CP02"].position = { x: 386, y: 410 };
  });
  assert.throws(() => validateGameData(moved), /does not cross its trigger/);
});

test("data check finds a trigger outside the area and a position outside its trigger", () => {
  const broken = withChanges((copy) => {
    copy.checkpoints["CH01-CP02"].trigger = { x: 950, y: 299, w: 30, h: 32 };
  });
  assert.throws(() => validateGameData(broken), /inside the area[\s\S]*inside its trigger|inside its trigger[\s\S]*inside the area/);
});
