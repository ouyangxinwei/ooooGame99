// 0040, 0125: chapter 1 played through the real keyboard and touch modules, and what a manual run saves.
import test from "node:test";
import assert from "node:assert/strict";
import { createController } from "../../game/app/controller.js";
import { createSaveStore } from "../../game/app/save-store.js";
import { CONTROL_MODE } from "../../game/core/control-mode.js";
import { RUN_STATUS } from "../../game/core/run-status.js";
import { planAutopilot } from "../../game/input/autopilot.js";
import { createKeyboardInput } from "../../game/input/keyboard.js";
import { combineInputs } from "../../game/input/manual-input.js";
import { TOUCH_ACTION, createTouchInput } from "../../game/input/touch.js";
import { STEP_MS } from "../../game/rules/constants.js";
import { isBodyBlocked } from "../../game/rules/movement.js";
import { getInteractionPrompt } from "../../game/rules/queries.js";
import { createCheckpointAutopilot, createInitialState } from "../../game/rules/state.js";
import { createFakeStorage, createRecordingLogger, loadGameData, withChanges } from "../fixtures/game-data.js";

const data = loadGameData();
const ACTION_KEY = { interact: "KeyE", advance_dialogue: "Space", attack: "KeyJ" };

function makeRun(gameData = data, controlMode = CONTROL_MODE.MANUAL) {
  const logger = createRecordingLogger();
  let controller = null;
  const isActive = () => controller.getSnapshot().controlMode === CONTROL_MODE.MANUAL && controller.getSnapshot().runStatus === RUN_STATUS.RUNNING;
  const touch = createTouchInput({ isActive });
  const keyboard = createKeyboardInput({
    isActive,
    onPauseToggle: () => controller.pause() || controller.resume(),
  });
  controller = createController({
    data: gameData, checkpointId: "CH01-CP01", seed: gameData.config.defaultSeed, logger, controlMode, manualInput: combineInputs([keyboard, touch]),
    saveStore: createSaveStore(createFakeStorage()), now: () => "2026-12-22T00:00:00.000Z",
  });
  return { controller, keyboard, touch, logger };
}

const event = (code) => ({ code, repeat: false, target: null, preventDefault() {} });

/** Stands in for a person: reads where to go from an autopilot plan of its own, but only presses keys. */
function createTypist(keyboard, gameData) {
  let plan = createInitialState({ data: gameData, checkpointId: "CH01-CP01", seed: 1 }).autopilot;
  const down = new Set();
  return (state) => {
    const { intents, autopilot } = planAutopilot({ ...state, autopilot: plan }, gameData);
    plan = autopilot;
    const wanted = new Set();
    for (const intent of intents) {
      if (intent.type !== "move") {
        keyboard.handleKeyDown(event(ACTION_KEY[intent.type]));
        keyboard.handleKeyUp(event(ACTION_KEY[intent.type]));
        continue;
      }
      if (intent.dx > 0.38) wanted.add("KeyD");
      if (intent.dx < -0.38) wanted.add("KeyA");
      if (intent.dy > 0.38) wanted.add("KeyS");
      if (intent.dy < -0.38) wanted.add("KeyW");
    }
    for (const code of down) if (!wanted.has(code)) { keyboard.handleKeyUp(event(code)); down.delete(code); }
    for (const code of wanted) if (!down.has(code)) { keyboard.handleKeyDown(event(code)); down.add(code); }
    return plan;
  };
}

test("chapter 1 can be finished with the keyboard alone; every checkpoint is saved and loads in autopilot mode", () => {
  const { controller, keyboard, logger } = makeRun();
  const type = createTypist(keyboard, data);
  assert.ok(controller.start());
  const idle = controller.getSnapshot().state.autopilot;
  const saves = new Map();
  for (let step = 0; controller.getSnapshot().state.progress.stage !== "chapter_complete"; step += 1) {
    const { state, save } = controller.getSnapshot();
    const plan = type(state);
    assert.ok(step < 60 * 180 && plan.phase !== "stuck", `stopped in ${state.progress.areaId}: ${plan.stuckReason}`);
    controller.advance(STEP_MS);
    if (save && !saves.has(save.checkpointId)) saves.set(save.checkpointId, controller.exportSave().text);
  }
  assert.deepEqual([...saves.keys()], ["CH01-CP02", "CH01-CP03", "CH01-CP04", "CH01-CP05", "CH01-CP06", "CH01-CP10", "CH01-CP07", "CH01-CP08", "CH01-CP09", "CH01-CP11"]);
  assert.ok(!logger.entries.some((e) => e.event === "save.skipped"));
  assert.deepEqual(controller.getSnapshot().state.autopilot, idle, "a keyboard run never moves the autopilot state");
  for (const [id, text] of saves) {
    const auto = makeRun(data, CONTROL_MODE.AUTOPILOT).controller;
    assert.ok(auto.importSave(text).ok, id);
    for (let step = 0; auto.getSnapshot().state.progress.stage !== "chapter_complete"; step += 1) {
      assert.ok(step < 60 * 180 && auto.getSnapshot().state.autopilot.phase !== "stuck", `${id}: autopilot stuck`);
      auto.advance(STEP_MS);
    }
  }
});

test("chapter 1 can be finished with the touch stick and buttons alone", () => {
  const { controller, touch } = makeRun();
  let plan = createInitialState({ data, checkpointId: "CH01-CP01", seed: 1 }).autopilot;
  const ACTION = { interact: TOUCH_ACTION.INTERACT, advance_dialogue: TOUCH_ACTION.ADVANCE, attack: TOUCH_ACTION.ATTACK };
  controller.start();
  for (let step = 0; controller.getSnapshot().state.progress.stage !== "chapter_complete"; step += 1) {
    const { state } = controller.getSnapshot();
    const planned = planAutopilot({ ...state, autopilot: plan }, data);
    plan = planned.autopilot;
    assert.ok(step < 60 * 180 && plan.phase !== "stuck", `stopped in ${state.progress.areaId}: ${plan.stuckReason}`);
    touch.endStick();
    for (const intent of planned.intents) {
      if (intent.type !== "move") touch.press(ACTION[intent.type]);
      else {
        touch.startStick();
        touch.moveStick(intent.dx, intent.dy);
      }
    }
    controller.advance(STEP_MS);
  }
});

test("stick and keys together move at normal speed", () => {
  const { controller, keyboard, touch } = makeRun();
  controller.start();
  const { x } = controller.getSnapshot().state.player;
  keyboard.handleKeyDown(event("KeyD"));
  touch.startStick();
  touch.moveStick(1, 0);
  for (let i = 0; i < 20; i += 1) controller.advance(STEP_MS);
  const moved = controller.getSnapshot().state.player.x - x;
  assert.ok(moved > 0 && moved <= (data.config.playerSpeed / 60) * 20 + 1e-6, String(moved));
});

test("the autopilot can go on from every open spot of a checkpoint trigger, wherever a player walked in", () => {
  for (const checkpoint of Object.values(data.checkpoints).filter((c) => c.trigger)) {
    const { x, y, w, h } = checkpoint.trigger;
    const autopilot = createCheckpointAutopilot(checkpoint, data);
    const target = data.autopilotRoutes[autopilot.routeId].waypoints[autopilot.waypointIndex];
    const area = data.areas[checkpoint.areaId];
    for (const [px, py] of [[x, y], [x + w - 1, y], [x, y + h - 1], [x + w - 1, y + h - 1]]) {
      const flags = Object.fromEntries((checkpoint.requiresFlags ?? []).map((flag) => [flag, true]));
      if (isBodyBlocked(px, py, 8, area, flags)) continue;
      for (let t = 0; t <= 1; t += 0.01) {
        assert.ok(!isBodyBlocked(px + (target.x - px) * t, py + (target.y - py) * t, 8, area, flags), `${checkpoint.id} from ${px},${py}`);
      }
    }
  }
});

test("a lost fight restarts a keyboard run at its last checkpoint, not at the opening, with no key held", () => {
  const mustFail = withChanges((c) => {
    c.config.combat.playerHp = 1;
    c.enemyTypes["CH01-ENEMY-MELEE"].windupSteps = 2;
  });
  const { controller, keyboard } = makeRun(mustFail);
  const type = createTypist(keyboard, mustFail);
  controller.start();
  for (let step = 0; !controller.getSnapshot().restartPending; step += 1) {
    assert.ok(step < 60 * 120, "never failed");
    type(controller.getSnapshot().state);
    controller.advance(STEP_MS);
  }
  keyboard.handleKeyDown(event("KeyA"));
  controller.advance(STEP_MS);
  const { state, runStatus } = controller.getSnapshot();
  assert.equal(runStatus, RUN_STATUS.RUNNING);
  assert.equal(state.progress.checkpointId, "CH01-CP04");
  const { x } = state.player;
  controller.advance(STEP_MS);
  assert.equal(controller.getSnapshot().state.player.x, x);
});

test("only the chosen source controls the character, and the mode is locked during a run", () => {
  const { controller, keyboard } = makeRun();
  controller.start();
  const start = controller.getSnapshot().state.player;
  for (let i = 0; i < 60; i += 1) controller.advance(STEP_MS);
  assert.equal(controller.getSnapshot().state.player.x, start.x, "no key, no movement: the autopilot is off");
  assert.equal(controller.setControlMode(CONTROL_MODE.AUTOPILOT), false);
  assert.ok(controller.returnToStart());
  assert.equal(controller.getSnapshot().runStatus, RUN_STATUS.NOT_STARTED);
  assert.ok(controller.setControlMode(CONTROL_MODE.AUTOPILOT));
  controller.start();
  keyboard.handleKeyDown(event("KeyA"));
  for (let i = 0; i < 60; i += 1) controller.advance(STEP_MS);
  assert.ok(controller.getSnapshot().state.player.x > start.x + 80, "the autopilot walks east whatever is pressed");
});

test("Esc pauses and resumes; a key held through the pause does not move the character afterwards", () => {
  const { controller, keyboard } = makeRun();
  controller.start();
  keyboard.handleKeyDown(event("KeyD"));
  controller.advance(STEP_MS);
  keyboard.handleKeyDown(event("Escape"));
  assert.equal(controller.getSnapshot().runStatus, RUN_STATUS.PAUSED);
  keyboard.handleKeyDown(event("KeyE"));
  keyboard.handleKeyDown(event("Escape"));
  assert.equal(controller.getSnapshot().runStatus, RUN_STATUS.RUNNING);
  const { x } = controller.getSnapshot().state.player;
  controller.advance(STEP_MS);
  assert.equal(controller.getSnapshot().state.player.x, x);
});

test("the prompt names what E would act on, and nothing out of reach or already done", () => {
  const state = createInitialState({ data, checkpointId: "CH01-CP01", seed: 1 });
  assert.equal(getInteractionPrompt(state, data), null);
  const near = { ...state, player: { ...state.player, x: 512, y: 350 } };
  assert.deepEqual(getInteractionPrompt(near, data), { targetId: "CH01-NPC-EVE", name: "伊芙", kind: "npc" });
  assert.equal(getInteractionPrompt({ ...near, events: { "CH01-E002": { status: "completed" } } }, data), null);
});
