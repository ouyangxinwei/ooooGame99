import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { deepFreeze } from "../../game/core/freeze.js";
import { planAutopilot } from "../../game/input/autopilot.js";
import { AUTOPILOT_PHASE, RULE_EVENT, STUCK_REASON } from "../../game/rules/constants.js";
import { createAdvanceDialogueIntent, createInteractIntent, createMoveIntent } from "../../game/rules/intents.js";
import { stepGame } from "../../game/rules/step.js";
import { currentSave, loadGameData, mainRoutes, stepOf, withChanges } from "../fixtures/game-data.js";

const data = loadGameData();
const CP03 = currentSave(readFileSync(new URL("../fixtures/saves/v2-ch01-cp03.json", import.meta.url), "utf8")).state;
const NEAR_TRACE = { x: 302, y: 190 };

/** A real A02 state (the CH01-CP03 save) moved to (x, y), with optional changes. */
function inA02({ x, y } = NEAR_TRACE, changes = {}) {
  return deepFreeze({
    ...CP03,
    progress: { ...CP03.progress, ...changes.progress },
    player: { ...CP03.player, x, y, ...changes.player },
    flags: { ...CP03.flags, ...changes.flags },
    events: { ...CP03.events, ...changes.events },
    autopilot: { ...CP03.autopilot, ...changes.autopilot },
  });
}

function step(state, intents, d = data) {
  const result = stepGame(state, { intents, autopilot: state.autopilot }, d);
  return { state: deepFreeze(result.state), events: result.events };
}

function tick(state, d = data) {
  const plan = planAutopilot(state, d);
  const result = stepGame(state, plan, d);
  return { state: deepFreeze(result.state), intents: plan.intents, events: result.events };
}

const types = (events) => events.map((e) => e.type);
const observing = { events: { "CH01-E011": { status: "in_progress", dialogueId: "CH01-CLUE-001", lineIndex: 0 } } };

test("interact beside the water trace starts CH01-E011 with the observation clue", () => {
  const { state, events } = step(inA02(), [createInteractIntent()]);
  assert.deepEqual(state.events["CH01-E011"], { status: "in_progress", dialogueId: "CH01-CLUE-001", lineIndex: 0 });
  assert.equal(events[0].type, RULE_EVENT.EVENT_STARTED);
  assert.equal(events[0].context.targetId, "CH01-OBS-CREEK-TRACE");
  assert.equal(events[0].context.targetKind, "observable");
});

test("interact away from the trace is rejected as too far and changes nothing", () => {
  const before = inA02({ x: 150, y: 130 });
  const { state, events } = step(before, [createInteractIntent()]);
  assert.deepEqual(state.events, before.events);
  assert.equal(events[0].type, RULE_EVENT.INTERACTION_REJECTED);
  assert.equal(events[0].context.reason, "too_far");
  assert.equal(events[0].context.eventId, "CH01-E011");
});

test("the water trace can be read again after completion, without completing anything twice", () => {
  const done = inA02(NEAR_TRACE, { flags: { ch01_creek_trace_observed: true }, events: { "CH01-E011": { status: "completed" } } });
  const { state, events } = step(done, [createInteractIntent()]);
  assert.equal(events[0].context.cause, "review");
  const read = step(state, [createAdvanceDialogueIntent()]);
  assert.deepEqual(read.events.map(({ type }) => type), [RULE_EVENT.EVENT_REVIEWED], "no reward, flag or quest");
  assert.deepEqual([read.state.events, read.state.flags, read.state.player.items], [done.events, done.flags, done.player.items]);
});

test("while an observation clue is shown, the player does not move and another interact is busy", () => {
  const before = inA02(NEAR_TRACE, observing);
  const moved = step(before, [createMoveIntent(1, 0)]);
  assert.equal(moved.state.player.x, before.player.x);
  const busy = step(before, [createInteractIntent()]);
  assert.equal(busy.events[0].context.reason, "busy");
  assert.deepEqual(busy.state.events, before.events, "the clue in progress is not replaced");
});

test("advancing the last clue line completes the observation and sets its flag only", () => {
  const { state, events } = step(inA02(NEAR_TRACE, observing), [createAdvanceDialogueIntent()]);
  assert.deepEqual(state.events["CH01-E011"], { status: "completed" });
  assert.equal(state.flags.ch01_creek_trace_observed, true);
  assert.deepEqual(state.progress.quests, CP03.progress.quests, "observing does not change quests");
  assert.equal(state.progress.objectiveId, CP03.progress.objectiveId);
  assert.deepEqual(types(events), [RULE_EVENT.EVENT_COMPLETED, RULE_EVENT.FLAG_SET, RULE_EVENT.ITEM_GAINED]);
});

test("the nearest object is chosen when an NPC and an observable thing are both in reach", () => {
  const both = withChanges((copy) => {
    copy.areas["CH01-A02"].markers.push({ id: "TEST-NPC", kind: "npc", x: 330, y: 190, label: "test" });
    copy.interactables["TEST-NPC"] = { ...copy.interactables["CH01-NPC-EVE"], id: "TEST-NPC", areaId: "CH01-A02", markerId: "TEST-NPC" };
  });
  const nearTrace = step(inA02({ x: 304, y: 205 }), [createInteractIntent()], both);
  assert.equal(nearTrace.events[0].context.targetId, "CH01-OBS-CREEK-TRACE");
  const nearNpc = step(inA02({ x: 326, y: 190 }), [createInteractIntent()], both);
  assert.equal(nearNpc.events[0].context.targetId, "TEST-NPC");
});

test("an observation in progress on a checkpoint makes it current but not saveable", () => {
  const onCp03 = inA02({ x: 106, y: 130 }, { ...observing, progress: { checkpointId: "CH01-CP02" } });
  const moved = withChanges((copy) => {
    copy.areas["CH01-A02"].markers.find((m) => m.id === "CH01-A02-TRACE").x = 110;
    copy.areas["CH01-A02"].markers.find((m) => m.id === "CH01-A02-TRACE").y = 150;
  });
  const { state, events } = step(onCp03, [], moved);
  assert.equal(state.progress.checkpointId, "CH01-CP03");
  const reached = events.find((e) => e.type === RULE_EVENT.CHECKPOINT_REACHED);
  assert.equal(reached.context.saveable, false);
});

test("the A02 exit is reached while CH01-Q002 is active, without needing the observation, and moves into A03 (0035)", () => {
  const { state, events } = step(inA02({ x: 940, y: 130 }), []);
  assert.equal(state.flags.ch01_creek_trace_observed, undefined);
  assert.equal(state.progress.stage, "forest_deep");
  assert.equal(state.progress.areaId, "CH01-A03");
  assert.equal(state.progress.enteredAreaId, "CH01-A03");
  // CH01-Q002 is still active, so the objective stays "follow the creek" (0035 section 4 item 2).
  assert.equal(state.progress.objectiveId, "CH01-OBJ-FOLLOW-CREEK");
  assert.equal(state.progress.quests["CH01-Q002"], "active");
  assert.deepEqual({ x: state.player.x, y: state.player.y }, { x: 30, y: 300 });
  assert.equal(types(events)[0], RULE_EVENT.EXIT_REACHED);
  assert.ok(!types(events).includes(RULE_EVENT.OBJECTIVE_CHANGED));
});

test("without CH01-Q002 the A02 exit is blocked with the missing quest as reason", () => {
  const outside = inA02({ x: 927, y: 130 }, { progress: { quests: { "CH01-Q001": "completed" } } });
  const { state, events } = step(outside, [createMoveIntent(1, 0)]);
  assert.equal(state.progress.stage, "creek_trail");
  assert.equal(events[0].type, RULE_EVENT.EXIT_BLOCKED);
  assert.equal(events[0].context.reason, "quest_missing");
});

test("the autopilot moves on to the A02 plan only after rules have moved the player into A02", () => {
  const plan = data.autopilotPlans["CH01-A01-PLAN"];
  const lastStep = { planId: plan.id, stepIndex: stepOf("CH01-A01-PLAN", "CH01-A01-R02"), routeId: "CH01-A01-R02", waypointIndex: 2, phase: AUTOPILOT_PHASE.RUNNING };
  // The stage says "in the creek" but the player is still in A01: never switch, report why.
  const wrongArea = inA02({ x: 912, y: 122 }, { progress: { areaId: "CH01-A01", enteredAreaId: "CH01-A01" }, autopilot: lastStep });
  const stuck = planAutopilot(wrongArea, data).autopilot;
  assert.equal(stuck.phase, AUTOPILOT_PHASE.STUCK);
  assert.match(stuck.stuckReason, new RegExp(`^${STUCK_REASON.PLAN_AREA_MISMATCH}:`));
  // After a real move into A02 it switches to step 1 of the A02 plan, with fresh step fields.
  const moved = planAutopilot(inA02({ x: 30, y: 130 }, { autopilot: lastStep }), data);
  assert.deepEqual(moved.intents, []);
  assert.equal(moved.autopilot.planId, "CH01-A02-PLAN");
  assert.equal(moved.autopilot.stepIndex, 0);
  assert.equal(moved.autopilot.routeId, "CH01-A02-R01");
  assert.equal(moved.autopilot.waypointIndex, 0);
});

test("a rejected observation makes the autopilot stuck once with the reason", () => {
  let state = inA02({ x: 200, y: 130 }, { autopilot: { stepIndex: 1, routeId: null, phase: AUTOPILOT_PHASE.RUNNING } });
  const first = tick(state);
  assert.deepEqual(first.intents.map((i) => i.type), ["interact"]);
  state = tick(first.state).state;
  assert.equal(state.autopilot.phase, AUTOPILOT_PHASE.STUCK);
  assert.match(state.autopilot.stuckReason, /^interaction_rejected:too_far/);
  assert.deepEqual(tick(state).intents, []);
});

test("standing inside a closed A02 exit (e.g. after a restore) the autopilot reports the reason", () => {
  let state = inA02({ x: 944, y: 130 }, {
    progress: { quests: { "CH01-Q001": "completed" } },
    autopilot: { stepIndex: stepOf("CH01-A02-PLAN", "CH01-A02-R02"), routeId: "CH01-A02-R02", waypointIndex: 3, phase: AUTOPILOT_PHASE.RUNNING },
  });
  let steps = 0;
  while (state.autopilot.phase !== AUTOPILOT_PHASE.STUCK) {
    state = tick(state).state;
    steps += 1;
    assert.ok(steps <= data.config.autopilot.stallStepLimit + 5, "never reported stuck");
  }
  assert.equal(state.autopilot.stuckReason, `${STUCK_REASON.EXIT_BLOCKED}:quest_missing CH01-Q002 active`);
});

// --- 0046: optional old facility record (CH01-E013) ---

const LOOKOUT = data.areas["CH01-A02"].markers.find((m) => m.id === "CH01-A02-LOOKOUT");
const AT_LOOKOUT = { x: 648, y: 72 };

/** Move along one axis until the player centre reaches `to` on that axis; fails if the player stops. */
function walkAxis(state, axis, to) {
  let current = state;
  for (let i = 0; i < 600 && current.player[axis] !== to; i += 1) {
    const sign = Math.sign(to - current.player[axis]);
    const before = current.player[axis];
    const next = step(current, [axis === "x" ? createMoveIntent(sign, 0) : createMoveIntent(0, sign)]).state;
    // Land exactly on the target when the last step would overshoot it.
    const overshot = Math.sign(to - next.player[axis]) !== sign && next.player[axis] !== to;
    current = overshot ? deepFreeze({ ...next, player: { ...next.player, [axis]: to } }) : next;
    assert.notEqual(current.player[axis], before, `blocked at (${current.player.x}, ${current.player.y})`);
  }
  assert.equal(current.player[axis], to);
  return current;
}

test("the lookout side path is walkable from the main path to the record and back (0046)", () => {
  let state = inA02({ x: 648, y: 130 });
  state = walkAxis(state, "y", AT_LOOKOUT.y);
  assert.ok(Math.hypot(LOOKOUT.x - state.player.x, LOOKOUT.y - state.player.y) <= 40);
  state = walkAxis(state, "y", 130);
  assert.deepEqual(state.events, CP03.events, "walking the side path starts no event");
});

test("observing the old facility record starts CH01-E013 with CH01-CLUE-004 and completes with its flag only", () => {
  const started = step(inA02(AT_LOOKOUT), [createInteractIntent()]);
  assert.deepEqual(started.state.events["CH01-E013"], { status: "in_progress", dialogueId: "CH01-CLUE-004", lineIndex: 0 });
  const done = step(started.state, [createAdvanceDialogueIntent()]);
  assert.deepEqual(done.state.events["CH01-E013"], { status: "completed" });
  assert.equal(done.state.flags.ch01_old_facility_observed, true);
  assert.deepEqual(done.state.progress.quests, CP03.progress.quests, "observing does not change quests");
  assert.equal(done.state.progress.objectiveId, CP03.progress.objectiveId);
  assert.deepEqual(types(done.events), [RULE_EVENT.EVENT_COMPLETED, RULE_EVENT.FLAG_SET, RULE_EVENT.ITEM_GAINED, RULE_EVENT.EXP_GAINED]);
  assert.deepEqual(done.state.player.items, { "weapon.gauging-pole": 1 }, "0133: found with the record");
});

test("the record can be read again, but not for the first time once CH01-Q002 is completed (0046 section 11.2)", () => {
  const observed = { flags: { ch01_old_facility_observed: true }, events: { "CH01-E013": { status: "completed" } } };
  const again = step(inA02(AT_LOOKOUT, observed), [createInteractIntent()]);
  assert.equal(again.events[0].context.cause, "review");
  const q002Done = { progress: { quests: { ...CP03.progress.quests, "CH01-Q002": "completed" } } };
  const closed = step(inA02(AT_LOOKOUT, q002Done), [createInteractIntent()]);
  assert.equal(closed.events[0].context.targetId, "CH01-OBS-OLD-FACILITY-RECORD");
  assert.equal(closed.events[0].context.reason, "precondition");
});

test("the record is out of reach of the main path and of every A02 main-route waypoint, so it never takes E011's place", () => {
  // 0093: the full-content demo's detour walks there on purpose; the main route never does.
  for (const route of mainRoutes("CH01-A02")) {
    for (const waypoint of route.waypoints) {
      assert.ok(Math.hypot(LOOKOUT.x - waypoint.x, LOOKOUT.y - waypoint.y) > 40, `${route.id} (${waypoint.x}, ${waypoint.y})`);
    }
  }
  const atTrace = step(inA02(NEAR_TRACE), [createInteractIntent()]);
  assert.equal(atTrace.state.events["CH01-E011"].status, "in_progress");
});
