import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createController } from "../../game/app/controller.js";
import { createSaveStore } from "../../game/app/save-store.js";
import { deepFreeze } from "../../game/core/freeze.js";
import { planAutopilot } from "../../game/input/autopilot.js";
import { AUTOPILOT_PHASE, RULE_EVENT, STEP_MS, STUCK_REASON } from "../../game/rules/constants.js";
import { validateGameData } from "../../game/rules/data-check.js";
import { createAdvanceDialogueIntent, createInteractIntent, createMoveIntent } from "../../game/rules/intents.js";
import { isBodyBlocked, isObstacleOpen, moveBody } from "../../game/rules/movement.js";
import { stepGame } from "../../game/rules/step.js";
import { SAVE_ERROR } from "../../game/save/save-errors.js";
import { validateSave } from "../../game/save/save-validation.js";
import { createFakeStorage, createRecordingLogger, loadGameData, withChanges } from "../fixtures/game-data.js";

const data = loadGameData();
const FIXTURE_CP04 = readFileSync(new URL("../fixtures/saves/v2-ch01-cp04.json", import.meta.url), "utf8");
const CP04 = JSON.parse(FIXTURE_CP04).state;
const A03 = data.areas["CH01-A03"];
const GATE = A03.obstacles.find((o) => o.id === "CH01-A03-GATE");
const HALF = data.config.playerHalfSize;
const NEAR_BARRIER = { x: 724, y: 140 };
const NEAR_LEVER = { x: 640, y: 200 };

// Story states a run passes through in A03 (each consistent with the rules' results).
const FOUND = {
  progress: { quests: { "CH01-Q001": "completed", "CH01-Q002": "completed", "CH01-Q003": "active" }, objectiveId: "CH01-OBJ-OPEN-GATE" },
  flags: { ch01_forest_barrier_found: true },
  events: { "CH01-E012": { status: "completed" } },
};
const OPENED = {
  progress: { quests: { "CH01-Q001": "completed", "CH01-Q002": "completed", "CH01-Q003": "completed" }, objectiveId: "CH01-OBJ-ENTER-RUINS" },
  flags: { ch01_forest_barrier_found: true, ch01_forest_gate_open: true },
  events: { "CH01-E012": { status: "completed" }, "CH01-E005": { status: "completed" } },
};
// OPENED with the forest encounter won as well (0036): what a normal run holds before the exit.
const OPENED_FOUGHT = {
  ...OPENED,
  flags: { ...OPENED.flags, ch01_forest_encounter_done: true },
  events: { ...OPENED.events, "CH01-E004": { status: "completed" } },
};

/** A real A03 state (the CH01-CP04 save) moved to (x, y), with optional changes. */
function inA03({ x, y }, changes = {}) {
  return deepFreeze({
    ...CP04,
    progress: { ...CP04.progress, ...changes.progress },
    player: { ...CP04.player, x, y, moving: false, ...changes.player },
    flags: { ...CP04.flags, ...changes.flags },
    events: { ...CP04.events, ...changes.events },
    autopilot: { ...CP04.autopilot, ...changes.autopilot },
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

function walk(state, dx, dy, steps) {
  let current = state;
  for (let i = 0; i < steps; i += 1) current = step(current, [createMoveIntent(dx, dy)]).state;
  return current;
}

function problemsOf(d) {
  try {
    validateGameData(d);
    return [];
  } catch (error) {
    return error.context.problems;
  }
}

const types = (events) => events.map((e) => e.type);

// --- Conditional obstacle (0035 section 4 item 3) ---

test("an obstacle without openWhenFlag always blocks; with it, a missing or false flag blocks and true opens", () => {
  const rock = A03.obstacles.find((o) => o.id === "wall-north");
  assert.equal(isObstacleOpen(rock, { ch01_forest_gate_open: true }), false);
  assert.equal(isObstacleOpen(GATE, {}), false);
  assert.equal(isObstacleOpen(GATE, { ch01_forest_gate_open: false }), false);
  assert.equal(isObstacleOpen(GATE, { ch01_forest_gate_open: true }), true);
  const inGate = { x: GATE.x + GATE.w / 2, y: GATE.y + GATE.h / 2 };
  assert.equal(isBodyBlocked(inGate.x, inGate.y, HALF, A03), true, "no flags given: closed");
  assert.equal(isBodyBlocked(inGate.x, inGate.y, HALF, A03, {}), true);
  assert.equal(isBodyBlocked(inGate.x, inGate.y, HALF, A03, { ch01_forest_gate_open: true }), false);
});

test("the closed gate stops every move, also sliding along it; the open gate lets the player through", () => {
  const closed = walk(inA03({ x: 740, y: 140 }, FOUND), 1, 0, 120);
  assert.equal(closed.player.x, GATE.x - HALF, "stops at the gate's west edge");
  const sliding = walk(inA03({ x: 740, y: 124 }, FOUND), 1, 0.4, 120);
  assert.ok(sliding.player.x <= GATE.x - HALF);
  const open = walk(inA03({ x: 740, y: 140 }, OPENED), 1, 0, 120);
  assert.ok(open.player.x > GATE.x + GATE.w + HALF, `passed the open gate (x ${open.player.x})`);
});

test("standing inside the opened gate (e.g. after a restore) the player can move out both ways", () => {
  const inside = inA03({ x: GATE.x + GATE.w / 2, y: 140 }, OPENED);
  assert.ok(walk(inside, 1, 0, 10).player.x > inside.player.x);
  assert.ok(walk(inside, -1, 0, 10).player.x < inside.player.x);
  const moved = moveBody(inside.player, { dx: 1, dy: 0 }, { speed: 90, stepSeconds: 1 / 60, halfSize: HALF, area: A03 });
  assert.equal(moved.moved, false, "without the flags the same body is boxed in by the closed gate");
});

test("spawn, checkpoint and route checks use the same rule and treat the gate as closed", () => {
  const inGate = { x: GATE.x + GATE.w / 2, y: 140 };
  const spawn = withChanges((copy) => {
    copy.areas["CH01-A02"].exits[0].onReach.transition.areaId = "CH01-A03";
    copy.areas["CH01-A02"].exits[0].onReach.transition.position = inGate;
  });
  assert.ok(problemsOf(spawn).some((p) => p.includes("transition position is blocked")));
  const waypoint = withChanges((copy) => {
    copy.autopilotRoutes["CH01-A03-R04"].waypoints[0] = { ...inGate, tolerance: 6 };
  });
  assert.ok(problemsOf(waypoint).some((p) => p.includes("route CH01-A03-R04 waypoint 0: position is blocked")));
  const checkpoint = withChanges((copy) => {
    copy.checkpoints["CH01-CP04"].position = inGate;
  });
  assert.ok(problemsOf(checkpoint).some((p) => p.includes("checkpoint CH01-CP04: start position is blocked")));
});

test("a restored save keeps the collision of its own flags: a position in the gate is valid only once it is open", () => {
  const save = (changes) => ({ ...JSON.parse(FIXTURE_CP04), state: inA03({ x: GATE.x + GATE.w / 2, y: 140 }, changes) });
  const closed = structuredClone(save({}));
  assert.throws(() => validateSave(closed, data), (error) => error.code === SAVE_ERROR.POSITION_BLOCKED);
  const open = structuredClone(save(OPENED));
  assert.doesNotThrow(() => validateSave(open, data));
  const { controller } = newController();
  assert.deepEqual(controller.importSave(JSON.stringify(open)), { ok: true, persisted: true });
  const restored = controller.getSnapshot().state;
  assert.ok(walk(restored, 1, 0, 20).player.x > restored.player.x, "moves on through the opened gate after restoring");
});

// --- Finding the barrier (CH01-E012) ---

test("observing the barrier in range completes CH01-Q002 and starts CH01-Q003 in one step, in a fixed log order", () => {
  const started = step(inA03(NEAR_BARRIER), [createInteractIntent()]);
  assert.equal(started.events[0].context.targetId, "CH01-OBS-FOREST-BARRIER");
  assert.equal(started.state.events["CH01-E012"].status, "in_progress");
  const { state, events } = step(started.state, [createAdvanceDialogueIntent()]);
  assert.deepEqual(types(events), [
    RULE_EVENT.EVENT_COMPLETED,
    RULE_EVENT.FLAG_SET,
    RULE_EVENT.QUEST_COMPLETED,
    RULE_EVENT.QUEST_STARTED,
    RULE_EVENT.OBJECTIVE_CHANGED,
  ]);
  assert.equal(events[2].context.questId, "CH01-Q002");
  assert.equal(events[3].context.questId, "CH01-Q003");
  assert.equal(events[3].context.eventId, "CH01-E012");
  assert.deepEqual(state.progress.quests, { "CH01-Q001": "completed", "CH01-Q002": "completed", "CH01-Q003": "active" });
  assert.equal(state.flags.ch01_forest_barrier_found, true);
  assert.equal(state.progress.objectiveId, "CH01-OBJ-OPEN-GATE");
});

test("observing the barrier out of range is rejected as too far", () => {
  const { state, events } = step(inA03({ x: 640, y: 140 }), [createInteractIntent()]);
  assert.equal(events[0].type, RULE_EVENT.INTERACTION_REJECTED);
  assert.equal(events[0].context.reason, "too_far");
  assert.equal(state.events["CH01-E012"], undefined);
});

// --- Operating the mechanism (CH01-E005) ---

test("operating before CH01-Q003 has started is rejected with precondition", () => {
  const { state, events } = step(inA03(NEAR_LEVER), [createInteractIntent()]);
  assert.equal(events[0].type, RULE_EVENT.INTERACTION_REJECTED);
  assert.equal(events[0].context.targetKind, "mechanism");
  assert.equal(events[0].context.reason, "precondition");
  assert.equal(state.flags.ch01_forest_gate_open, undefined);
});

test("operating completes at once: flag, quest, objective and collision change in the same step", () => {
  const before = inA03(NEAR_LEVER, FOUND);
  const { state, events } = step(before, [createInteractIntent()]);
  assert.deepEqual(types(events), [
    RULE_EVENT.EVENT_STARTED,
    RULE_EVENT.EVENT_COMPLETED,
    RULE_EVENT.FLAG_SET,
    RULE_EVENT.QUEST_COMPLETED,
    RULE_EVENT.OBJECTIVE_CHANGED,
  ]);
  assert.deepEqual(events[0].context, {
    areaId: "CH01-A03",
    eventId: "CH01-E005",
    targetId: "CH01-MECH-FOREST-GATE",
    targetKind: "mechanism",
    from: "not_started",
    to: "in_progress",
    cause: "interact",
  });
  assert.equal(events[1].context.cause, "operated");
  assert.equal(events[1].context.targetId, "CH01-MECH-FOREST-GATE");
  assert.equal(events[1].context.targetKind, "mechanism");
  assert.deepEqual(state.events["CH01-E005"], { status: "completed" });
  assert.equal(state.flags.ch01_forest_gate_open, true);
  assert.equal(state.progress.quests["CH01-Q003"], "completed");
  assert.equal(state.progress.objectiveId, "CH01-OBJ-ENTER-RUINS");
  const inGate = { x: GATE.x + GATE.w / 2, y: 140 };
  assert.equal(isBodyBlocked(inGate.x, inGate.y, HALF, A03, before.flags), true);
  assert.equal(isBodyBlocked(inGate.x, inGate.y, HALF, A03, state.flags), false);
});

test("operating again is rejected as already completed, not precondition, and changes nothing", () => {
  const opened = inA03(NEAR_LEVER, OPENED);
  const { state, events } = step(opened, [createInteractIntent()]);
  assert.equal(events[0].context.reason, "already_completed");
  assert.deepEqual(state.flags, opened.flags);
  assert.deepEqual(state.progress, opened.progress);
});

// --- A03 exit (0035 decision 4; 0037: now the move into A04) ---

test("the A03 exit needs the won encounter and the open gate, then moves the player into A04", () => {
  // Stepping into the exit trigger without the flags (only possible in a test state).
  const blocked = step(inA03({ x: 927, y: 140 }, FOUND), [createMoveIntent(1, 0)]);
  assert.equal(blocked.events[0].type, RULE_EVENT.EXIT_BLOCKED);
  assert.equal(blocked.events[0].context.reason, "flag_missing");
  const { state } = step(inA03({ x: 944, y: 140 }, OPENED_FOUGHT), []);
  assert.equal(state.progress.stage, "waterway_ruins");
  assert.equal(state.progress.areaId, "CH01-A04");
  assert.equal(state.progress.objectiveId, "CH01-OBJ-SEARCH-RUINS");
  assert.notEqual(data.stageInfo[state.progress.stage].result, true);
  assert.deepEqual([state.player.x, state.player.y, state.player.facing], [30, 270, "east"]);
  assert.equal(state.progress.quests["CH01-Q004"], undefined);
  // 0037: the retired end stage and objective of 0035 are gone from the data.
  assert.ok(!data.stages.includes("forest_exit_reached"));
  assert.equal(Object.hasOwn(data.objectives, "CH01-OBJ-A03-DONE"), false);
});

// --- Autopilot ---

test("the autopilot moves on to the A03 plan only after rules have moved the player into A03", () => {
  const plan = data.autopilotPlans["CH01-A02-PLAN"];
  const lastStep = { planId: plan.id, stepIndex: 2, routeId: "CH01-A02-R02", waypointIndex: 3, phase: AUTOPILOT_PHASE.RUNNING };
  const stillInA02 = inA03({ x: 912, y: 130 }, {
    progress: { areaId: "CH01-A02", enteredAreaId: "CH01-A02" },
    autopilot: lastStep,
  });
  const stuck = planAutopilot(stillInA02, data).autopilot;
  assert.equal(stuck.phase, AUTOPILOT_PHASE.STUCK);
  assert.match(stuck.stuckReason, new RegExp(`^${STUCK_REASON.PLAN_AREA_MISMATCH}:`));
  const moved = planAutopilot(inA03({ x: 30, y: 300 }, { autopilot: lastStep }), data);
  assert.equal(moved.autopilot.planId, "CH01-A03-PLAN");
  assert.equal(moved.autopilot.stepIndex, 0);
  assert.equal(moved.autopilot.routeId, "CH01-A03-R01");
});

test("a rejected operation makes the autopilot stuck once with the reason, without sending it again", () => {
  let state = inA03(NEAR_LEVER, { autopilot: { stepIndex: 5, routeId: null, waypointIndex: 0, phase: AUTOPILOT_PHASE.RUNNING } });
  const first = tick(state);
  assert.deepEqual(first.intents.map((i) => i.type), ["interact"]);
  state = first.state;
  const second = tick(state);
  state = second.state;
  assert.equal(state.autopilot.phase, AUTOPILOT_PHASE.STUCK);
  assert.match(state.autopilot.stuckReason, new RegExp(`^${STUCK_REASON.INTERACTION_REJECTED}:precondition `));
  for (let i = 0; i < 10; i += 1) {
    const next = tick(state);
    assert.deepEqual(next.intents, []);
    state = next.state;
  }
});

test("with the gate still closed the walk to the exit cannot pass it and ends stuck", () => {
  let state = inA03(NEAR_LEVER, { ...FOUND, autopilot: { stepIndex: 6, routeId: "CH01-A03-R04", waypointIndex: 0, phase: AUTOPILOT_PHASE.RUNNING } });
  for (let i = 0; state.autopilot.phase !== AUTOPILOT_PHASE.STUCK; i += 1) {
    assert.ok(i < 60 * 20, "never reported stuck");
    state = tick(state).state;
    assert.ok(state.player.x <= GATE.x - HALF, "crossed the closed gate");
  }
  assert.match(state.autopilot.stuckReason, new RegExp(`^${STUCK_REASON.NO_PROGRESS}`));
});

// --- Saves and the upgrade path (0035 decision 3) ---

function newController() {
  const controller = createController({
    data,
    checkpointId: "CH01-CP01",
    seed: data.config.defaultSeed,
    logger: createRecordingLogger(),
    saveStore: createSaveStore(createFakeStorage()),
    now: () => "2026-12-20T00:00:00.000Z",
  });
  return { controller };
}

test("the CH01-CP04 save holds the state of 0035 section 4 item 6, round-trips and runs to the A05 end", () => {
  assert.equal(CP04.progress.areaId, "CH01-A03");
  assert.equal(CP04.progress.enteredAreaId, "CH01-A03");
  assert.equal(CP04.progress.stage, "forest_deep");
  assert.deepEqual(CP04.progress.quests, { "CH01-Q001": "completed", "CH01-Q002": "active" });
  assert.equal(CP04.progress.objectiveId, "CH01-OBJ-FOLLOW-CREEK");
  assert.ok(!Object.keys(CP04.flags).some((flagId) => flagId.startsWith("ch01_forest_")));
  assert.deepEqual([CP04.autopilot.planId, CP04.autopilot.stepIndex], ["CH01-A03-PLAN", 0]);
  const { controller } = newController();
  assert.deepEqual(controller.importSave(FIXTURE_CP04), { ok: true, persisted: true });
  assert.equal(controller.exportSave().text, JSON.stringify(JSON.parse(FIXTURE_CP04), null, 2));
  for (let frame = 0; controller.getSnapshot().state.autopilot.phase !== AUTOPILOT_PHASE.COMPLETED; frame += 1) {
    assert.ok(frame < 60 * 180 && controller.getSnapshot().state.autopilot.phase !== AUTOPILOT_PHASE.STUCK, "did not reach the A05 end");
    controller.advance(STEP_MS);
  }
  assert.equal(controller.getSnapshot().state.progress.stage, "chapter_complete");
});

test("CP04 and the end of A03 plan step 0 lie west of the reserved encounter space; CP05 (0036) lies after it", () => {
  const [space] = A03.reservedSpaces;
  const cp04 = data.checkpoints["CH01-CP04"];
  assert.ok(cp04.position.x + HALF < space.x);
  assert.ok(cp04.trigger.x + cp04.trigger.w <= space.x);
  const step0 = data.autopilotPlans["CH01-A03-PLAN"].steps[0];
  assert.equal(cp04.planStepIndex, 0);
  assert.ok(data.autopilotRoutes[step0.routeId].waypoints.every((w) => w.x + HALF < space.x));
  assert.deepEqual(Object.values(data.checkpoints).filter((c) => c.areaId === "CH01-A03").map((c) => c.id), ["CH01-CP04", "CH01-CP05"]);
  const cp05 = data.checkpoints["CH01-CP05"];
  assert.ok(cp05.trigger.x >= space.x + space.w, "CP05 lies east of the encounter space");
});

test("A03 saves are rejected when a forest flag or quest has no source", () => {
  const save = (changes) => structuredClone({ ...JSON.parse(FIXTURE_CP04), state: inA03(CP04.player, changes) });
  assert.doesNotThrow(() => validateSave(save(FOUND), data));
  assert.doesNotThrow(() => validateSave(save(OPENED), data));
  const assertInconsistent = (changes, what) =>
    assert.throws(() => validateSave(save(changes), data), (error) => error.code === SAVE_ERROR.STORY_INCONSISTENT && error.context.what === what);
  assertInconsistent({ flags: { ch01_forest_gate_open: true } }, "flag_without_event");
  assertInconsistent({ progress: { quests: { "CH01-Q001": "completed", "CH01-Q002": "active", "CH01-Q003": "active" } } }, "quest_source");
  // The mechanism operated without the barrier found: CH01-Q003 has no source.
  assertInconsistent({
    progress: { quests: { "CH01-Q001": "completed", "CH01-Q002": "active", "CH01-Q003": "completed" }, objectiveId: "CH01-OBJ-ENTER-RUINS" },
    flags: { ch01_forest_gate_open: true },
    events: { "CH01-E005": { status: "completed" } },
  }, "quest_source");
});

// --- Data checks (0035 section 4 item 8) ---

test("data checks find bad conditional obstacles, routes through a closed gate, bad operate events and quest sources", () => {
  const cases = [
    [(c) => { c.areas["CH01-A03"].obstacles[0].openWhenFlag = "no_such_flag"; }, "flag no_such_flag is missing"],
    [(c) => { c.flags.test_flag = { id: "test_flag", label: "test" }; c.areas["CH01-A03"].obstacles[0].openWhenFlag = "test_flag"; }, "no event sets flag test_flag"],
    [(c) => { c.autopilotPlans["CH01-A03-PLAN"].steps.splice(5, 1); }, "route CH01-A03-R04 crosses CH01-A03-GATE before ch01_forest_gate_open is set"],
    [(c) => { c.events["CH01-E005"].dialogueId = "CH01-CLUE-002"; }, "an operate event has no dialogue"],
    [(c) => { c.interactables["CH01-MECH-FOREST-GATE"].kind = "observable"; }, "an operate event needs a mechanism target"],
    [(c) => { c.events["CH01-E005"].onComplete.startQuests = ["CH01-Q003"]; }, "quest CH01-Q003: started by more than one source"],
    [(c) => { c.events["CH01-E012"].onComplete.startQuests = ["CH01-Q001"]; }, "started quest CH01-Q001 is missing or already active"],
    [(c) => { Object.assign(c.areas["CH01-A03"].markers.find((m) => m.id === "CH01-A03-TRACKS"), { x: 300, y: 300 }); }, "contains marker CH01-A03-TRACKS"],
    [(c) => { c.areas["CH01-A03"].obstacles.push({ id: "test-rock", kind: "rock", x: 400, y: 340, w: 10, h: 10 }); }, "overlaps obstacle test-rock"],
  ];
  for (const [mutate, expected] of cases) {
    const problems = problemsOf(withChanges(mutate));
    assert.ok(problems.some((p) => p.includes(expected)), `expected "${expected}" in ${JSON.stringify(problems)}`);
  }
});
