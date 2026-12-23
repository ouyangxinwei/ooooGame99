// 0168: the perceive action (sourceflow rules section 4.1), reading a clue again, and the canal waterline.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createController, NOTICE } from "../../game/app/controller.js";
import { CONTROL_MODE } from "../../game/core/control-mode.js";
import { deepFreeze } from "../../game/core/freeze.js";
import { createKeyboardInput } from "../../game/input/keyboard.js";
import { TOUCH_ACTION, createTouchInput } from "../../game/input/touch.js";
import { drawPerception } from "../../game/render/perception-layer.js";
import { RULE_EVENT, STEP_MS } from "../../game/rules/constants.js";
import { createAdvanceDialogueIntent, createInteractIntent, createMoveIntent, createPerceiveIntent } from "../../game/rules/intents.js";
import { canPerceive, getPerceivedPaths } from "../../game/rules/perception.js";
import { getInteractionPrompt, getObservedMarkerIds } from "../../game/rules/queries.js";
import { stepGame } from "../../game/rules/step.js";
import { readSaveText, saveToText, serializeSave } from "../../game/save/save-codec.js";
import { createRecordingLogger, currentSave, loadGameData } from "../fixtures/game-data.js";

const data = loadGameData();
const read = (name) => currentSave(readFileSync(new URL(`../fixtures/saves/${name}.json`, import.meta.url), "utf8")).state;
const CP06 = read("v2-ch01-cp06");
const CP07 = read("v2-ch01-cp07");
const CP08 = read("v2-ch01-cp08");
const LEARNED = { ch01_perception_tutorial_done: true };
const HALL = { x: 660, y: 320 };
const { showSteps } = data.config.perception;

function at(base, place, changes = {}) {
  return deepFreeze({
    ...base,
    player: { ...base.player, ...place, moving: false },
    flags: { ...base.flags, ...changes.flags },
    events: { ...base.events, ...changes.events },
    world: changes.world ?? {},
  });
}

function step(state, intents = []) {
  const result = stepGame(state, { intents, autopilot: state.autopilot }, data);
  return { state: deepFreeze(result.state), events: result.events };
}

const can = (state) => canPerceive({ story: state, world: state.world, player: state.player }, data);
const stopped = { "CH01-E018": { status: "completed" }, "CH01-E003": { status: "completed" } };
const inHall = (flags = {}, changes = {}) => at(CP06, HALL, { flags: { ...LEARNED, ch01_a04_guardian_stopped: true, ...flags }, events: stopped, ...changes });

test("perceiving shows the water for its steps, cannot be repeated meanwhile, leaves everything else alone and lets the player walk", () => {
  const before = inHall();
  let { state, events } = step(before, [createPerceiveIntent()]);
  assert.deepEqual(events.map(({ type }) => type), [RULE_EVENT.PERCEPTION_USED]);
  assert.deepEqual([state.flags, state.events, state.progress, state.player], [before.flags, before.events, before.progress, before.player]);
  assert.equal(can(state), false);
  for (let left = showSteps; left > 1; left -= 1) {
    const next = step(state, [createPerceiveIntent(), createMoveIntent(0, 1)]);
    assert.deepEqual(next.events.filter(({ type }) => type === RULE_EVENT.PERCEPTION_USED), []);
    state = next.state;
    assert.ok(getPerceivedPaths(state, data), `still visible with ${left} left`);
  }
  assert.ok(state.player.y > before.player.y);
  state = step(state).state;
  assert.equal(getPerceivedPaths(state, data), null);
  assert.deepEqual(state.world, {});
});

test("it does nothing before it is learned, away from water, in a fight or while something is read", () => {
  const reading = inHall({}, { events: { ...stopped, "CH01-E019": { status: "in_progress", dialogueId: "CH01-CLUE-008", lineIndex: 0 } } });
  const fighting = inHall({}, { world: { encounter: { id: "CH01-ENC-GUARDIAN", status: "active" } } });
  for (const state of [at(CP06, HALL), at(CP06, { x: 200, y: 270 }, { flags: LEARNED }), at(CP08, { x: 712, y: 326 }, { flags: LEARNED }), reading]) {
    assert.equal(can(state), false);
    const { state: after, events } = step(state, [createPerceiveIntent()]);
    assert.deepEqual([events.filter(({ type }) => type === RULE_EVENT.PERCEPTION_USED), after.world], [[], {}]);
  }
  assert.equal(can(fighting), false);
});

test("what is seen follows the real state of the water, and never names the answer", () => {
  const ends = (state) => getPerceivedPaths({ ...state, world: { perception: { stepsLeft: 90 } } }, data).paths.map((path) => path.end);
  assert.deepEqual(ends(inHall()), ["flows", "broken"]);
  assert.deepEqual(ends(inHall({ ch01_a04_branch_board_raised: true })), ["flows", "still"]);
  assert.deepEqual(ends(inHall({ ch01_a04_branch_board_raised: true, ch01_diversion_aligned: true })), ["flows"]);
  assert.deepEqual(ends(at(CP07, { x: 300, y: 272 })), ["flows", "swirls"]);
  assert.deepEqual(ends(at(CP07, { x: 300, y: 272 }, { flags: { ch01_node_stabilized: true } })), ["flows", "still"]);
});

test("touching the core shows the water too, also when it is touched again", () => {
  const core = at(CP06, { x: 240, y: 236 });
  const touched = step(core, [createInteractIntent()]).state;
  assert.ok(getPerceivedPaths(touched, data));
  const again = step(at(CP06, { x: 240, y: 236 }, { flags: LEARNED, events: { "CH01-E003": { status: "completed" } } }), [createInteractIntent()]);
  assert.equal(again.events[0].context.cause, "review");
  assert.ok(getPerceivedPaths(again.state, data));
});

test("a save never holds what is perceived, and going to another area ends it", () => {
  const state = { ...CP06, world: { perception: { stepsLeft: 50 } } };
  const save = serializeSave(state, { createdAt: "t", gameVersion: "0.1.36" });
  assert.deepEqual(save.state.world, {});
  assert.deepEqual(readSaveText(saveToText(save), data).state, CP06);
  const leaving = step(at(CP07, { x: 940, y: 272 }, { flags: { ch01_node_stabilized: true }, events: { "CH01-E007": { status: "completed" } }, world: { perception: { stepsLeft: 50 } } }));
  assert.equal(leaving.state.progress.areaId, "CH01-A06");
  assert.deepEqual(leaving.state.world, {});
});

test("F and the touch button ask for it; the hint comes once, only to a player who can use it", () => {
  const keyboard = createKeyboardInput({ isActive: () => true, onPauseToggle: () => false });
  keyboard.handleKeyDown({ code: "KeyF", target: null, preventDefault() {} });
  assert.deepEqual(keyboard.takeIntents(), [createPerceiveIntent()]);
  const touch = createTouchInput({ isActive: () => true });
  touch.press(TOUCH_ACTION.PERCEIVE);
  assert.deepEqual(touch.takeIntents(), [createPerceiveIntent()]);

  const CP07_TEXT = readFileSync(new URL("../fixtures/saves/v2-ch01-cp07.json", import.meta.url), "utf8");
  const run = (controlMode, twice = false) => {
    const controller = createController({
      data, checkpointId: "CH01-CP01", seed: 1, logger: createRecordingLogger(), now: () => "t", controlMode,
      manualInput: { takeIntents: () => [], clear() {} },
      planInput: (s) => ({ intents: [], autopilot: s.autopilot }),
    });
    controller.start();
    const kinds = [];
    for (let round = 0; round < (twice ? 2 : 1); round += 1) {
    if (round > 0) controller.restart();
    assert.ok(controller.importSave(CP07_TEXT).ok);
    if (round > 0) kinds.push("restart");
    for (let i = 0; i < 60 * 7; i += 1) {
      controller.advance(STEP_MS);
      if (i === 60 * 4 && round === 0) assert.equal(kinds.length, 1, "the notice of the import is not cut off");
      const { notice } = controller.getSnapshot();
      if (kinds.at(-1) !== notice?.kind) kinds.push(notice?.kind);
    }
    }
    return kinds;
  };
  assert.equal(CP07.flags.ch01_perception_tutorial_done, true);
  assert.ok(run(CONTROL_MODE.MANUAL).includes(NOTICE.PERCEIVE_HINT));
  // Restarting begins a new run, which may tell it again.
  assert.equal(run(CONTROL_MODE.MANUAL, true).filter((kind) => kind === NOTICE.PERCEIVE_HINT).length, 2);
  assert.ok(!run(CONTROL_MODE.AUTOPILOT).includes(NOTICE.PERCEIVE_HINT));
});

test("a clue is offered again under its own prompt and stays marked as seen; people and spent things are not", () => {
  const track = data.areas["CH01-A04"].markers.find((m) => m.id === "CH01-A04-SEALED-CABINET");
  const seen = at(CP06, { x: track.x, y: track.y - 30 }, { events: { "CH01-E017": { status: "completed" } } });
  assert.deepEqual(getInteractionPrompt(seen, data), { targetId: "CH01-OBS-A04-SEALED-CABINET", name: "封存柜", kind: "review" });
  let { state } = step(seen, [createInteractIntent()]);
  assert.ok(getObservedMarkerIds(state, data).has("CH01-A04-SEALED-CABINET"));
  const events = [];
  for (let i = 0; i < 2; i += 1) {
    const next = step(state, [createAdvanceDialogueIntent()]);
    state = next.state;
    events.push(...next.events.map(({ type }) => type));
  }
  assert.deepEqual(events, [RULE_EVENT.DIALOGUE_ADVANCED, RULE_EVENT.EVENT_REVIEWED]);
  assert.deepEqual([state.events, state.flags, state.player, state.progress], [seen.events, seen.flags, seen.player, seen.progress]);

  const tray = data.areas["CH01-A04"].markers.find((m) => m.id === "CH01-A04-TOOL-TRAY");
  const empty = at(CP06, { x: tray.x, y: tray.y + 26 }, { flags: { ch01_a04_limit_pin_obtained: true }, events: { "CH01-E015": { status: "completed" } } });
  assert.equal(getInteractionPrompt(empty, data), null);
  assert.equal(step(empty, [createInteractIntent()]).events[0].context.reason, "already_completed");
});

test("the canal waterline: optional, on the way to Eve, and it changes nothing", () => {
  const before = at(CP08, { x: 620, y: 362 });
  let { state } = step(before, [createInteractIntent()]);
  assert.equal(state.events["CH01-E021"].dialogueId, "CH01-CLUE-009");
  state = step(state, [createAdvanceDialogueIntent()]).state;
  assert.equal(state.events["CH01-E021"].status, "completed");
  assert.deepEqual([state.flags, state.player.items, state.player.build, state.progress.quests, state.progress.objectiveId], [before.flags, before.player.items, before.player.build, before.progress.quests, before.progress.objectiveId]);
});

test("every kind of path is drawn with finite numbers, and nothing without a view", () => {
  const arcs = [];
  const context = new Proxy({}, { get: (target, key) => (key === "arc" ? (...args) => arcs.push(args) : (target[key] ?? (() => {}))), set: (target, key, value) => { target[key] = value; return true; } });
  drawPerception(context, null);
  assert.equal(arcs.length, 0);
  for (const area of Object.values(data.areas)) {
    for (const path of area.waterways?.paths ?? []) {
      for (const at of [1, 60, 179]) {
        arcs.length = 0;
        drawPerception(context, { paths: [path], step: at, steps: 180 });
        assert.ok(arcs.length > 0 && arcs.flat().every((v) => typeof v !== "number" || Number.isFinite(v)), `${path.end} at ${at}`);
      }
    }
  }
});

test("weak water leaves faint ripples, water that rises and falls now strong and now faint ones (0199)", () => {
  const strongest = (strength, step) => {
    const seen = [];
    const context = new Proxy({}, { get: () => () => {}, set: (_target, key, value) => { if (key === "globalAlpha") seen.push(value); return true; } });
    drawPerception(context, { step, steps: 1000, paths: [{ points: [[0, 0], [400, 0]], end: "flows", ...(strength && { strength }) }] });
    return Math.max(...seen);
  };
  assert.equal(strongest("weak", 100), 0.4 * strongest(undefined, 100));
  const uneven = Array.from({ length: 60 }, (_, index) => strongest("uneven", 100 + index));
  assert.ok(Math.min(...uneven) < 0.2 && Math.max(...uneven) > 0.9);
});
