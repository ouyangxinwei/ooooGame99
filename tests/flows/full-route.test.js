// 0093: the full-content demo route (?route=full): the main line plus every optional detour, driven by the
// same autopilot and rules; the main route and its checkpoints and saves stay exactly as they were.
import test from "node:test";
import assert from "node:assert/strict";
import { createController, NOTICE } from "../../game/app/controller.js";
import { createSaveStore } from "../../game/app/save-store.js";
import { deepFreeze } from "../../game/core/freeze.js";
import { planAutopilot } from "../../game/input/autopilot.js";
import { AUTOPILOT_PHASE, AUTOPILOT_ROUTE, RULE_EVENT, STEP_MS, STUCK_REASON } from "../../game/rules/constants.js";
import { validateGameData } from "../../game/rules/data-check.js";
import { createInitialState } from "../../game/rules/state.js";
import { stepGame } from "../../game/rules/step.js";
import { readSaveText } from "../../game/save/save-codec.js";
import { createFakeStorage, createRecordingLogger, loadGameData, withChanges } from "../fixtures/game-data.js";

const data = loadGameData();
const OPTIONAL_EVENTS = ["CH01-E022", "CH01-E023", "CH01-E013", "CH01-E014", "CH01-E015", "CH01-E016", "CH01-E017", "CH01-E019", "CH01-E021"];
const OPTIONAL_FLAGS = ["ch01_old_facility_observed", "ch01_a04_limit_pin_obtained", "ch01_a04_positioning_mechanism_locked", "ch01_a04_maintenance_record_found"];
const MAX_FRAMES = 60 * 60 * 12;

/** A storage that keeps every text written to it, so each checkpoint save of a run can be checked. */
function recordingStorage() {
  const storage = createFakeStorage();
  const written = [];
  const setItem = storage.setItem.bind(storage);
  storage.setItem = (key, value) => {
    written.push(value);
    setItem(key, value);
  };
  return { storage, written };
}

function newController({ route, checkpointId = "CH01-CP01", storage = createFakeStorage() } = {}) {
  return createController({
    data,
    checkpointId,
    seed: data.config.defaultSeed,
    logger: createRecordingLogger(),
    saveStore: createSaveStore(storage),
    now: () => "2026-12-21T00:00:00.000Z",
    autopilotRoute: route,
  });
}

/** Run until the plan completes; collects every notice kind seen and fails if the run gets stuck. */
function runToEnd(controller) {
  const notices = [];
  let last = controller.getSnapshot().notice;
  for (let frame = 0; controller.getSnapshot().state.autopilot.phase !== AUTOPILOT_PHASE.COMPLETED; frame += 1) {
    const { state } = controller.getSnapshot();
    assert.ok(
      frame < MAX_FRAMES && state.autopilot.phase !== AUTOPILOT_PHASE.STUCK,
      `stuck in ${state.progress.areaId} at ${state.autopilot.planId}#${state.autopilot.stepIndex}: ${state.autopilot.stuckReason}`,
    );
    controller.advance(STEP_MS);
    const notice = controller.getSnapshot().notice;
    if (notice !== last) {
      notices.push(notice);
      last = notice;
    }
  }
  return { state: controller.getSnapshot().state, notices };
}

test("the full route runs a new game to the end of chapter 1 with every optional event done in order", () => {
  const { storage, written } = recordingStorage();
  const controller = newController({ route: AUTOPILOT_ROUTE.FULL, storage });
  assert.equal(controller.getSnapshot().autopilotRoute, AUTOPILOT_ROUTE.FULL);
  controller.start();
  const { state, notices } = runToEnd(controller);
  assert.equal(state.flags.ch01_completed, true);
  for (const id of OPTIONAL_EVENTS) assert.equal(state.events[id]?.status, "completed", id);
  for (const id of OPTIONAL_FLAGS) assert.equal(state.flags[id], true, id);
  // The mechanism was tried before the pin and the valve before the board: each hint once, with its own text.
  const hints = notices.filter((n) => n.kind === NOTICE.INTERACTION_HINT);
  assert.deepEqual(hints.map((n) => [n.code, n.message]), [
    ["CH01-E004", data.encounters["CH01-ENC-FOREST"].startHint],
    ["CH01-E016", data.events["CH01-E016"].refusalHints[0].text],
    ["CH01-E018", data.encounters["CH01-ENC-GUARDIAN"].startHint],
    ["CH01-E006", data.events["CH01-E006"].refusalHints[0].text],
  ]);
  // Every checkpoint saved as on the main route, and each save loads.
  const checkpoints = written.map((text) => readSaveText(text, data).save.checkpointId);
  assert.deepEqual(checkpoints, ["CH01-CP02", "CH01-CP03", "CH01-CP04", "CH01-CP05", "CH01-CP06", "CH01-CP10", "CH01-CP07", "CH01-CP08", "CH01-CP09", "CH01-CP09", "CH01-CP11"]);
});

test("the main route (the default) still skips every detour and shows no hint but the start of the two fights", () => {
  const controller = newController();
  assert.equal(controller.getSnapshot().autopilotRoute, AUTOPILOT_ROUTE.MAIN);
  controller.start();
  const { state, notices } = runToEnd(controller);
  assert.equal(state.flags.ch01_completed, true);
  for (const id of OPTIONAL_EVENTS) assert.equal(state.events[id], undefined, id);
  for (const id of OPTIONAL_FLAGS) assert.equal(state.flags[id], undefined, id);
  assert.deepEqual(notices.filter((n) => n.kind === NOTICE.INTERACTION_HINT).map((n) => n.code), ["CH01-E004", "CH01-E018"]);
});

test("a save taken on the full route finishes on the main route, and the other way round", () => {
  const { storage, written } = recordingStorage();
  const full = newController({ route: AUTOPILOT_ROUTE.FULL, storage });
  full.start();
  runToEnd(full);
  const cp07 = written.find((text) => readSaveText(text, data).save.checkpointId === "CH01-CP07");
  const main = newController();
  assert.equal(main.importSave(cp07).ok, true);
  const after = runToEnd(main).state;
  assert.equal(after.flags.ch01_completed, true);
  assert.equal(after.flags.ch01_a04_maintenance_record_found, true, "optional results kept from the full run");

  const plain = recordingStorage();
  const mainRun = newController({ storage: plain.storage });
  mainRun.start();
  runToEnd(mainRun);
  const cp04 = plain.written.find((text) => readSaveText(text, data).save.checkpointId === "CH01-CP04");
  const demo = newController({ route: AUTOPILOT_ROUTE.FULL });
  assert.equal(demo.importSave(cp04).ok, true);
  const end = runToEnd(demo).state;
  for (const id of ["CH01-E014", "CH01-E015", "CH01-E016", "CH01-E017"]) assert.equal(end.events[id]?.status, "completed", id);
  assert.equal(end.player.build.exp, 30, "A03 and A04 finds give 5 each, the raider and the guardian 10 each");
  assert.equal(end.events["CH01-E013"], undefined, "A02 lay before that save");
});

test("the full route from a state that already holds the pin skips the try and still finishes A04", () => {
  const start = createInitialState({ data, checkpointId: "CH01-CP06", seed: data.config.defaultSeed });
  let state = deepFreeze({
    ...start,
    flags: { ...start.flags, ch01_a04_limit_pin_obtained: true },
    events: { ...start.events, "CH01-E015": { status: "completed" } },
  });
  const rejected = [];
  for (let i = 0; i < MAX_FRAMES && state.progress.areaId === "CH01-A04"; i += 1) {
    const plan = planAutopilot(state, data, { route: AUTOPILOT_ROUTE.FULL });
    assert.notEqual(plan.autopilot.phase, AUTOPILOT_PHASE.STUCK, plan.autopilot.stuckReason);
    const result = stepGame(state, plan, data);
    for (const e of result.events) if (e.type === RULE_EVENT.INTERACTION_REJECTED) rejected.push(e.context.eventId);
    state = deepFreeze(result.state);
  }
  assert.equal(state.progress.areaId, "CH01-A05");
  assert.deepEqual(rejected, ["CH01-E006"], "the lock was never tried without the pin; the valve was, before the board");
  assert.equal(state.events["CH01-E016"]?.status, "completed");
  assert.equal(state.events["CH01-E017"]?.status, "completed");
});

test("a probe that is out of reach or started anyway makes the run stuck with its reason", () => {
  const start = createInitialState({ data, checkpointId: "CH01-CP06", seed: data.config.defaultSeed });
  const probeIndex = data.autopilotPlans["CH01-A04-PLAN"].steps.findIndex((s) => s.kind === "probe");
  const atProbe = (player, extra = {}) =>
    deepFreeze({ ...start, player: { ...start.player, ...player }, autopilot: { ...start.autopilot, stepIndex: probeIndex, routeId: null, ...extra } });
  const far = planAutopilot(atProbe({ x: 336, y: 330 }), data, { route: AUTOPILOT_ROUTE.FULL });
  assert.equal(far.autopilot.phase, AUTOPILOT_PHASE.STUCK);
  assert.match(far.autopilot.stuckReason, new RegExp(`^${STUCK_REASON.INTERACTION_REJECTED}:too_far`));
  const started = deepFreeze({ ...atProbe({ x: 336, y: 262 }, { actionSent: true }), events: { ...start.events, "CH01-E016": { status: "completed" } } });
  const stuck = planAutopilot(started, data, { route: AUTOPILOT_ROUTE.FULL });
  assert.equal(stuck.autopilot.stuckReason, `${STUCK_REASON.PROBE_NOT_REFUSED}:CH01-E016`);
});

test("data checks keep detours off checkpoints, plan ends and stages, and check the main line without them", () => {
  const problemsOf = (mutate) => {
    try {
      validateGameData(withChanges(mutate));
      return [];
    } catch (error) {
      return error.context.problems;
    }
  };
  assert.deepEqual(problemsOf(() => {}), []);
  const cases = [
    [(d) => { d.autopilotPlans["CH01-A04-PLAN"].steps[0].detour = true; }, "plan step 0 must not be a detour"],
    [(d) => { d.autopilotPlans["CH01-A04-PLAN"].steps[0].detour = true; }, "the first step must not be a detour"],
    [(d) => { d.autopilotPlans["CH01-A04-PLAN"].steps.at(-1).detour = true; }, "the last step must not be a detour"],
    [(d) => { const s = d.autopilotPlans["CH01-A04-PLAN"].steps.find((x) => x.kind === "probe"); delete s.detour; }, "a probe must be a detour"],
    [(d) => { const s = d.autopilotPlans["CH01-A02-PLAN"].steps.find((x) => x.routeId === "CH01-A02-X01"); s.untilStage = "forest_deep"; }, "a detour must not reach a stage"],
    // The main line is checked with the detours left out: here the valve would follow a detour walk only.
    [(d) => { const steps = d.autopilotPlans["CH01-A04-PLAN"].steps; steps.find((x) => x.routeId === "CH01-A04-R02").detour = true; }, "must follow a walk step ending near the target"],
  ];
  for (const [mutate, expected] of cases) {
    const problems = problemsOf(mutate);
    assert.ok(problems.some((p) => p.includes(expected)), `${expected}\n${problems.join("\n")}`);
  }
});
