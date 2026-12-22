// 0058-0061: the optional A04 maintenance side room (tool tray CH01-E015, positioning mechanism CH01-E016,
// sealed cabinet CH01-E017): layout, reach, state order, the one missing-pin hint (0083 decision B),
// saves and isolation from the main line.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createController, NOTICE } from "../../game/app/controller.js";
import { deepFreeze } from "../../game/core/freeze.js";
import { AUTOPILOT_PHASE, RULE_EVENT, STEP_MS } from "../../game/rules/constants.js";
import { validateGameData } from "../../game/rules/data-check.js";
import { createAdvanceDialogueIntent, createInteractIntent, createMoveIntent } from "../../game/rules/intents.js";
import { isDecorShown } from "../../game/rules/queries.js";
import { stepGame } from "../../game/rules/step.js";
import { findNearestInteractable } from "../../game/rules/story.js";
import { deserializeSave, serializeSave } from "../../game/save/save-codec.js";
import { SAVE_ERROR } from "../../game/save/save-errors.js";
import { validateSave } from "../../game/save/save-validation.js";
import { currentSave, createRecordingLogger, loadGameData, mainRoutes, withChanges } from "../fixtures/game-data.js";

const data = loadGameData();
const FIXTURE_CP06 = readFileSync(new URL("../fixtures/saves/v2-ch01-cp06.json", import.meta.url), "utf8");
const CP06 = currentSave(FIXTURE_CP06).state;
const A04 = data.areas["CH01-A04"];
const marker = (id) => A04.markers.find((m) => m.id === id);
const TRAY = marker("CH01-A04-TOOL-TRAY");
const LOCK = marker("CH01-A04-POSITIONING-LOCK");
const CABINET = marker("CH01-A04-SEALED-CABINET");
const CORE = marker("CH01-A04-CORE");
const VALVE = marker("CH01-A04-VALVE");
const PIN = "ch01_a04_limit_pin_obtained";
const LOCKED = "ch01_a04_positioning_mechanism_locked";
const RECORD = "ch01_a04_maintenance_record_found";
const SIDE_FLAGS = [PIN, LOCKED, RECORD];
const SIDE_EVENTS = ["CH01-E015", "CH01-E016", "CH01-E017"];
const HINT = "定位机构仍有些松动。缺少合适的限位销，无法将它固定。";
// Stand points: on the walkway for the north objects, beside the cabinet for the south one (all 34 away).
const AT_TRAY = { x: 108, y: 270 };
const AT_LOCK = { x: 336, y: 270 };
const AT_CABINET = { x: 142, y: 372 };
const WALKWAY = { top: 258, bottom: 282 };
const HALF = data.config.playerHalfSize;

function at(base, { x, y }, changes = {}) {
  return deepFreeze({
    ...base,
    player: { ...base.player, x, y, moving: false },
    flags: { ...base.flags, ...changes.flags },
    events: { ...base.events, ...changes.events },
  });
}

function step(state, intents) {
  const result = stepGame(state, { intents, autopilot: state.autopilot }, data);
  return { state: deepFreeze(result.state), events: result.events };
}

function interact(state) {
  return step(state, [createInteractIntent()]);
}

function readToEnd(state, eventId) {
  let current = state;
  for (let i = 0; i < 10 && current.events[eventId]?.status === "in_progress"; i += 1) {
    current = step(current, [createAdvanceDialogueIntent()]).state;
  }
  return current;
}

function rejection(events) {
  return events.find((e) => e.type === RULE_EVENT.INTERACTION_REJECTED)?.context ?? null;
}

function walkAxis(state, axis, to) {
  let current = state;
  for (let i = 0; i < 600 && current.player[axis] !== to; i += 1) {
    const sign = Math.sign(to - current.player[axis]);
    const before = current.player[axis];
    const next = step(current, [axis === "x" ? createMoveIntent(sign, 0) : createMoveIntent(0, sign)]).state;
    const overshot = Math.sign(to - next.player[axis]) !== sign && next.player[axis] !== to;
    current = overshot ? deepFreeze({ ...next, player: { ...next.player, [axis]: to } }) : next;
    assert.notEqual(current.player[axis], before, `blocked at (${current.player.x}, ${current.player.y})`);
  }
  assert.equal(current.player[axis], to);
  return current;
}

const overlaps = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
// The three object pictures (0086 outlines; the swung cabinet door and the loose catch reach a little out).
const OBJECT_BOXES = [
  { x: 76, y: 178, w: 64, h: 36 },
  { x: 304, y: 176, w: 64, h: 38 },
  { x: 78, y: 298, w: 70, h: 50 },
];
const inside = (d, box) => d.x >= box.x && d.y >= box.y && d.x + d.w <= box.x + box.w && d.y + d.h <= box.y + box.h;
const sideDecor = A04.decor.filter((d) => OBJECT_BOXES.some((box) => inside(d, box)));

// --- Data and layout ---

test("the side room objects, events, flags and clues are linked as registered (0058-0060)", () => {
  const tray = data.interactables["CH01-OBS-A04-TOOL-TRAY"];
  const lock = data.interactables["CH01-MECH-A04-POSITIONING-LOCK"];
  const cabinet = data.interactables["CH01-OBS-A04-SEALED-CABINET"];
  assert.deepEqual([tray.kind, tray.markerId, tray.eventId], ["observable", "CH01-A04-TOOL-TRAY", "CH01-E015"]);
  assert.deepEqual([lock.kind, lock.markerId, lock.eventId], ["mechanism", "CH01-A04-POSITIONING-LOCK", "CH01-E016"]);
  assert.deepEqual([cabinet.kind, cabinet.markerId, cabinet.eventId], ["observable", "CH01-A04-SEALED-CABINET", "CH01-E017"]);
  const [e15, e16, e17] = SIDE_EVENTS.map((id) => data.events[id]);
  assert.deepEqual([e15.kind, e15.dialogueId, e15.requires.flags, e15.onComplete.setFlags], ["observe", "CH01-CLUE-005", [], [PIN]]);
  assert.deepEqual([e16.kind, e16.requires.flags, e16.onComplete.setFlags], ["operate", [PIN], [LOCKED]]);
  assert.deepEqual(e16.missingFlagHint, { flag: PIN, text: HINT });
  assert.deepEqual([e17.kind, e17.dialogueId, e17.requires.flags, e17.onComplete.setFlags], ["observe", "CH01-CLUE-006", [LOCKED], [RECORD]]);
  for (const e of [e15, e16, e17]) {
    assert.equal(e.onComplete.objectiveId, undefined);
    assert.equal(e.onComplete.startQuests, undefined);
    assert.equal(e.onComplete.completeQuests, undefined);
  }
  assert.equal(data.dialogues["CH01-CLUE-005"].lines[0].text, "托盘里留着一枚旧式维护限位销，销体上的刻痕与定位槽的形状相合。它应该能用来固定定位机构。");
  assert.deepEqual(data.dialogues["CH01-CLUE-006"].lines.map((l) => l.text), [
    "入口维护室 · 维修交接摘录。定位机构检修记录：限位销为本机构专用固定件。重新装配时，应确认销体完全卡入定位槽，再检查机构是否稳固。",
    "检修完成后，记录当前状态并将工具归回托盘。若定位件缺失或无法卡止，不得强行操作导流装置。",
  ]);
});

test("a hint must name one of the event's required flags and carry text", () => {
  const broken = withChanges((d) => {
    d.events["CH01-E016"].missingFlagHint = { flag: "ch01_diversion_aligned", text: "" };
  });
  assert.throws(() => validateGameData(broken), (error) => {
    const problems = error.context.problems.join("\n");
    return problems.includes("missingFlagHint flag ch01_diversion_aligned is not a required flag") && problems.includes("missingFlagHint has no text");
  });
});

test("the side room keeps out of the walkway and adds no obstacle (0084/0086)", () => {
  assert.deepEqual(A04.obstacles.map((o) => o.id), [
    "CH01-A04-SLUICE", "wall-north", "wall-south", "core-plinth", "room-wall-north", "room-wall-south",
    "rubble-01", "rubble-02", "rubble-03", "rubble-04",
  ]);
  for (const m of [TRAY, LOCK, CABINET]) {
    assert.ok(m.y + 5 < WALKWAY.top || m.y - 5 > WALKWAY.bottom, `${m.id} marker on the walkway`);
  }
  assert.equal(sideDecor.length, 14);
  for (const d of sideDecor) {
    assert.ok(d.y + d.h <= WALKWAY.top || d.y >= WALKWAY.bottom, `decor at (${d.x}, ${d.y}) on the walkway`);
    for (const o of A04.obstacles) assert.equal(overlaps(d, o), false, `decor at (${d.x}, ${d.y}) over ${o.id}`);
  }
});

test("no two interaction circles overlap, so the core and the valve keep their reach", () => {
  const all = [TRAY, LOCK, CABINET, CORE, VALVE];
  for (let i = 0; i < all.length; i += 1) {
    for (let j = i + 1; j < all.length; j += 1) {
      const d = Math.hypot(all[i].x - all[j].x, all[i].y - all[j].y);
      assert.ok(d > 80, `${all[i].id} and ${all[j].id} are ${d.toFixed(1)} apart`);
    }
  }
});

test("where the autopilot interacts in A04 its own target stays the nearest; no waypoint is in side room reach", () => {
  assert.equal(findNearestInteractable("CH01-A04", { x: 240, y: 236 }, data).target.id, "CH01-OBS-SOURCE-CORE");
  assert.equal(findNearestInteractable("CH01-A04", { x: 560, y: 332 }, data).target.id, "CH01-MECH-DIVERSION-VALVE");
  // 0093: only the main route; the full-content demo's detours stop there on purpose.
  for (const route of mainRoutes("CH01-A04")) {
    const last = route.waypoints.at(-1);
    for (const m of [TRAY, LOCK, CABINET]) {
      assert.ok(Math.hypot(m.x - last.x, m.y - last.y) > 40, `${route.id} stops in reach of ${m.id}`);
    }
  }
});

test("each object is reached on foot from the room entrance (CP06) and is the nearest target there", () => {
  const start = at(CP06, CP06.player);
  const cases = [
    [AT_TRAY, "CH01-OBS-A04-TOOL-TRAY", [["x", AT_TRAY.x]]],
    [AT_LOCK, "CH01-MECH-A04-POSITIONING-LOCK", [["x", AT_LOCK.x]]],
    [AT_CABINET, "CH01-OBS-A04-SEALED-CABINET", [["x", AT_CABINET.x], ["y", AT_CABINET.y]]],
  ];
  for (const [point, targetId, moves] of cases) {
    let state = start;
    for (const [axis, to] of moves) state = walkAxis(state, axis, to);
    const nearest = findNearestInteractable("CH01-A04", state.player, data);
    assert.equal(nearest.target.id, targetId);
    assert.ok(nearest.distance <= 40, `${targetId} out of reach (${nearest.distance})`);
    assert.ok(state.player.y + HALF < 390, "the body stays off the south wall");
    assert.deepEqual(state.player, { ...state.player, ...point });
  }
});

// --- State order, repeats and the hint ---

test("E015: the pin is obtained only after the clue has been read, once", () => {
  let state = at(CP06, AT_TRAY);
  state = interact(state).state;
  assert.equal(state.events["CH01-E015"].status, "in_progress");
  assert.equal(state.flags[PIN], undefined, "not obtained when the clue starts");
  state = readToEnd(state, "CH01-E015");
  assert.equal(state.events["CH01-E015"].status, "completed");
  assert.equal(state.flags[PIN], true);
  const again = interact(state);
  assert.equal(rejection(again.events).reason, "already_completed");
  assert.equal(rejection(again.events).hintEventId, undefined);
  assert.equal(again.state.flags, state.flags);
});

test("E016 without the pin is refused with the hint and changes nothing; with it one interact locks", () => {
  const without = at(CP06, AT_LOCK);
  const refused = interact(without);
  assert.deepEqual(
    { reason: rejection(refused.events).reason, hint: rejection(refused.events).hintEventId },
    { reason: "precondition", hint: "CH01-E016" },
  );
  assert.equal(refused.state.events, without.events);
  assert.equal(refused.state.flags, without.flags);
  const withPin = at(CP06, AT_LOCK, { flags: { [PIN]: true }, events: { "CH01-E015": { status: "completed" } } });
  const locked = interact(withPin);
  assert.equal(locked.state.events["CH01-E016"].status, "completed");
  assert.equal(locked.state.flags[LOCKED], true);
  assert.equal(locked.state.flags[PIN], true, "the pin is not used up");
  const again = interact(locked.state);
  assert.equal(rejection(again.events).reason, "already_completed");
  assert.equal(rejection(again.events).hintEventId, undefined);
  assert.equal(again.state.flags[LOCKED], true);
});

test("no other refusal carries the hint: too far, busy, other events' preconditions", () => {
  const far = interact(at(CP06, { x: 336, y: 300 }));
  assert.equal(findNearestInteractable("CH01-A04", { x: 336, y: 300 }, data).target.id, "CH01-MECH-A04-POSITIONING-LOCK");
  assert.equal(rejection(far.events).reason, "too_far");
  assert.equal(rejection(far.events).hintEventId, undefined);
  const busy = interact(at(CP06, AT_LOCK, { events: { "CH01-E015": { status: "in_progress", dialogueId: "CH01-CLUE-005", lineIndex: 0 } } }));
  assert.equal(rejection(busy.events).reason, "busy");
  assert.equal(rejection(busy.events).hintEventId, undefined);
  const cabinet = interact(at(CP06, AT_CABINET));
  assert.equal(rejection(cabinet.events).reason, "precondition");
  assert.equal(rejection(cabinet.events).hintEventId, undefined);
  assert.equal(cabinet.state.events["CH01-E017"], undefined);
  assert.equal(cabinet.state.flags[RECORD], undefined);
});

test("E017: readable only once locked; the record flag is set after the last line, once", () => {
  const unlocked = at(CP06, AT_CABINET, { flags: { [PIN]: true }, events: { "CH01-E015": { status: "completed" } } });
  assert.equal(rejection(interact(unlocked).events).reason, "precondition");
  let state = at(CP06, AT_CABINET, {
    flags: { [PIN]: true, [LOCKED]: true },
    events: { "CH01-E015": { status: "completed" }, "CH01-E016": { status: "completed" } },
  });
  state = interact(state).state;
  assert.equal(state.events["CH01-E017"].status, "in_progress");
  state = step(state, [createAdvanceDialogueIntent()]).state;
  assert.equal(state.flags[RECORD], undefined, "not read before the last line");
  state = readToEnd(state, "CH01-E017");
  assert.equal(state.events["CH01-E017"].status, "completed");
  assert.equal(state.flags[RECORD], true);
  assert.equal(rejection(interact(state).events).reason, "already_completed");
});

test("the pictures follow the three flags (0087 truth table)", () => {
  const shown = (flags) => sideDecor.filter((d) => d.showWhenFlag || d.hideWhenFlag).filter((d) => isDecorShown(d, flags));
  const pinInTray = (items) => items.some((d) => d.hideWhenFlag === PIN);
  const closedDoor = (items) => items.some((d) => d.hideWhenFlag === LOCKED && d.kind === "log");
  const lockedParts = (items) => items.filter((d) => d.showWhenFlag === LOCKED).length;
  const record = (items) => items.some((d) => d.hideWhenFlag === RECORD);
  const initial = shown({});
  assert.deepEqual([pinInTray(initial), closedDoor(initial), lockedParts(initial)], [true, true, 0]);
  const pin = shown({ [PIN]: true });
  assert.deepEqual([pinInTray(pin), closedDoor(pin), lockedParts(pin)], [false, true, 0]);
  const locked = shown({ [PIN]: true, [LOCKED]: true });
  assert.deepEqual([pinInTray(locked), closedDoor(locked), lockedParts(locked) >= 3, record(locked)], [false, false, true, true]);
  const read = shown({ [PIN]: true, [LOCKED]: true, [RECORD]: true });
  assert.deepEqual([closedDoor(read), lockedParts(read) >= 3, record(read)], [false, true, false]);
});

// --- Saves ---

test("each side room stage survives save and load under schema 2; a flag without its event is refused", () => {
  const stages = [
    { flags: { [PIN]: true }, events: { "CH01-E015": { status: "completed" } } },
    { flags: { [PIN]: true, [LOCKED]: true }, events: { "CH01-E015": { status: "completed" }, "CH01-E016": { status: "completed" } } },
    {
      flags: { [PIN]: true, [LOCKED]: true, [RECORD]: true },
      events: { "CH01-E015": { status: "completed" }, "CH01-E016": { status: "completed" }, "CH01-E017": { status: "completed" } },
    },
  ];
  for (const changes of stages) {
    const save = serializeSave(at(CP06, AT_LOCK, changes), { createdAt: "t", gameVersion: "test" });
    assert.equal(save.schemaVersion, 3);
    assert.doesNotThrow(() => validateSave(structuredClone(save), data));
    const restored = deserializeSave(structuredClone(save), data);
    for (const flagId of SIDE_FLAGS) assert.equal(restored.flags[flagId], changes.flags[flagId]);
    for (const eventId of SIDE_EVENTS) assert.deepEqual(restored.events[eventId], changes.events[eventId]);
  }
  const fixture = currentSave(FIXTURE_CP06);
  assert.doesNotThrow(() => validateSave(structuredClone(fixture), data), "an old save without the side room loads");
  const old = deserializeSave(structuredClone(fixture), data);
  for (const flagId of SIDE_FLAGS) assert.equal(old.flags[flagId], undefined);
  assert.equal(rejection(interact(at(old, AT_LOCK)).events).hintEventId, "CH01-E016", "an old save counts as not started");
  const forged = { ...structuredClone(fixture), state: at(CP06, AT_LOCK, { flags: { [PIN]: true, [LOCKED]: true }, events: { "CH01-E015": { status: "completed" } } }) };
  assert.throws(
    () => validateSave(structuredClone(forged), data),
    (error) => error.code === SAVE_ERROR.STORY_INCONSISTENT && error.context.what === "flag_without_event",
  );
});

// --- Main line isolation ---

test("nothing on the main line requires the side room", () => {
  for (const area of Object.values(data.areas)) {
    for (const exit of area.exits ?? []) {
      for (const flagId of exit.requiresFlags ?? []) assert.equal(SIDE_FLAGS.includes(flagId), false, exit.id);
    }
  }
  assert.deepEqual(A04.exits[0].requiresFlags, ["ch01_diversion_aligned"]);
  for (const event of Object.values(data.events).filter((e) => !SIDE_EVENTS.includes(e.id))) {
    for (const flagId of [...(event.requires?.flags ?? []), ...(event.requires?.flagsNot ?? [])]) {
      assert.equal(SIDE_FLAGS.includes(flagId), false, event.id);
    }
  }
  // 0093: side room steps exist only as detours of the full-content demo, which the main route skips.
  for (const plan of Object.values(data.autopilotPlans)) {
    for (const s of plan.steps) if (SIDE_EVENTS.includes(s.eventId)) assert.equal(s.detour, true, plan.id);
  }
});

test("the autopilot runs from CP06 to the end of chapter 1 without touching the side room", () => {
  const controller = createController({ data, checkpointId: "CH01-CP06", seed: data.config.defaultSeed, logger: createRecordingLogger(), now: () => "t" });
  controller.start();
  for (let frame = 0; frame < 60 * 60 * 5 && controller.getSnapshot().state.autopilot.phase !== AUTOPILOT_PHASE.COMPLETED; frame += 1) {
    controller.advance(STEP_MS);
  }
  const { state } = controller.getSnapshot();
  assert.equal(state.autopilot.phase, AUTOPILOT_PHASE.COMPLETED);
  assert.equal(state.flags.ch01_completed, true);
  for (const id of SIDE_EVENTS) assert.equal(state.events[id], undefined);
  for (const id of SIDE_FLAGS) assert.equal(state.flags[id], undefined);
});

// --- The hint reaches the player through the controller (0083 decision B) ---

/** A scripted input source: walk east along the walkway to x, then press interact on every step. */
function walkThenInteract(toX) {
  return (state) => {
    const intents = state.player.x < toX ? [createMoveIntent(1, 0)] : [createInteractIntent()];
    return { intents, autopilot: state.autopilot };
  };
}

function hintController(toX) {
  const controller = createController({
    data,
    checkpointId: "CH01-CP06",
    seed: data.config.defaultSeed,
    logger: createRecordingLogger(),
    now: () => "t",
    planInput: walkThenInteract(toX),
  });
  controller.start();
  return controller;
}

test("the refused mechanism shows the hint once while it is on screen, then again; state never changes", () => {
  const controller = hintController(AT_LOCK.x);
  let frame = 0;
  for (; frame < 600 && controller.getSnapshot().notice === null; frame += 1) controller.advance(STEP_MS);
  const first = controller.getSnapshot().notice;
  assert.deepEqual({ kind: first.kind, code: first.code, message: first.message }, { kind: NOTICE.INTERACTION_HINT, code: "CH01-E016", message: HINT });
  for (let i = 0; i < 120; i += 1) controller.advance(STEP_MS);
  assert.equal(controller.getSnapshot().notice, first, "pressing again while it shows does not repeat it");
  for (let i = 0; i < 200; i += 1) controller.advance(STEP_MS);
  const second = controller.getSnapshot().notice;
  assert.ok(second.id > first.id, "after about 5 s a new press shows it again");
  const { state } = controller.getSnapshot();
  for (const id of SIDE_FLAGS) assert.equal(state.flags[id], undefined);
  assert.equal(state.events["CH01-E016"], undefined);
});

test("other refusals never show a notice: the completed tray, or pressing far from anything", () => {
  const tray = createController({
    data,
    checkpointId: "CH01-CP06",
    seed: data.config.defaultSeed,
    logger: createRecordingLogger(),
    now: () => "t",
    planInput: (state) => {
      if (state.player.x < AT_TRAY.x) return { intents: [createMoveIntent(1, 0)], autopilot: state.autopilot };
      if (state.events["CH01-E015"]?.status === "in_progress") return { intents: [createAdvanceDialogueIntent()], autopilot: state.autopilot };
      return { intents: [createInteractIntent()], autopilot: state.autopilot };
    },
  });
  tray.start();
  for (let i = 0; i < 400; i += 1) tray.advance(STEP_MS);
  assert.equal(tray.getSnapshot().state.flags[PIN], true);
  assert.equal(tray.getSnapshot().notice, null);
  const nowhere = hintController(480);
  for (let i = 0; i < 600; i += 1) nowhere.advance(STEP_MS);
  assert.equal(nowhere.getSnapshot().notice, null);
});
