// Longer than 400 lines on purpose (standard 3.3): two areas that are played as one.
// 0037: A04 old waterway ruins (CH01-E003 first perception, CH01-E006 diversion) and A05 source node
// (CH01-E007), their checkpoints, saves, autopilot and the flag-driven decor.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createController } from "../../game/app/controller.js";
import { createSaveStore } from "../../game/app/save-store.js";
import { RecoverableError } from "../../game/core/errors.js";
import { deepFreeze } from "../../game/core/freeze.js";
import { planAutopilot } from "../../game/input/autopilot.js";
import { AUTOPILOT_PHASE, RULE_EVENT, STEP_MS, STUCK_REASON } from "../../game/rules/constants.js";
import { validateGameData } from "../../game/rules/data-check.js";
import { createAdvanceDialogueIntent, createInteractIntent, createMoveIntent } from "../../game/rules/intents.js";
import { isBodyBlocked } from "../../game/rules/movement.js";
import { getObservedMarkerIds, isDecorShown, isResultStage } from "../../game/rules/queries.js";
import { stepGame } from "../../game/rules/step.js";
import { SAVE_ERROR } from "../../game/save/save-errors.js";
import { validateSave } from "../../game/save/save-validation.js";
import { currentSave, createFakeStorage, createRecordingLogger, loadGameData, stepOf, withChanges } from "../fixtures/game-data.js";

const data = loadGameData();
const FIXTURE_CP05 = readFileSync(new URL("../fixtures/saves/v2-ch01-cp05.json", import.meta.url), "utf8");
const FIXTURE_CP06 = readFileSync(new URL("../fixtures/saves/v2-ch01-cp06.json", import.meta.url), "utf8");
const FIXTURE_CP07 = readFileSync(new URL("../fixtures/saves/v2-ch01-cp07.json", import.meta.url), "utf8");
const CP06 = currentSave(FIXTURE_CP06).state;
const CP07 = currentSave(FIXTURE_CP07).state;
const A04 = data.areas["CH01-A04"];
const A05 = data.areas["CH01-A05"];
const SLUICE = A04.obstacles.find((o) => o.id === "CH01-A04-SLUICE");
const HALF = data.config.playerHalfSize;
const NEAR_CORE = { x: 240, y: 236 };
const NEAR_VALVE = { x: 560, y: 332 };
const NEAR_NODE = { x: 480, y: 272 };

// 0167: the guardian has stopped and the branch board is up, so that the valve works.
const READY = {
  flags: { ch01_a04_guardian_stopped: true, ch01_a04_branch_board_raised: true },
  events: { "CH01-E018": { status: "completed" }, "CH01-E020": { status: "completed" } },
};

/** A real state of a saved run moved to (x, y), with optional changes. */
function at(base, { x, y }, changes = {}) {
  return deepFreeze({
    ...base,
    progress: { ...base.progress, ...changes.progress },
    player: { ...base.player, x, y, moving: false },
    flags: { ...base.flags, ...changes.flags },
    events: { ...base.events, ...changes.events },
    autopilot: { ...base.autopilot, ...changes.autopilot },
  });
}

function step(state, intents) {
  const result = stepGame(state, { intents, autopilot: state.autopilot }, data);
  return { state: deepFreeze(result.state), events: result.events };
}

function tick(state) {
  const plan = planAutopilot(state, data);
  const result = stepGame(state, plan, data);
  return { state: deepFreeze(result.state), intents: plan.intents, events: result.events };
}

function readAll(state) {
  let current = state;
  for (let i = 0; i < 5 && current.events["CH01-E003"]?.status === "in_progress"; i += 1) {
    current = step(current, [createAdvanceDialogueIntent()]).state;
  }
  return current;
}

function newController(storage = createFakeStorage()) {
  const logger = createRecordingLogger();
  const controller = createController({
    data,
    checkpointId: "CH01-CP01",
    seed: data.config.defaultSeed,
    logger,
    saveStore: createSaveStore(storage),
    now: () => "2026-12-21T00:00:00.000Z",
  });
  return { controller, logger, storage };
}

function runToEnd(controller) {
  for (let frame = 0; controller.getSnapshot().state.autopilot.phase !== AUTOPILOT_PHASE.COMPLETED; frame += 1) {
    const { state } = controller.getSnapshot();
    assert.ok(frame < 60 * 120 && state.autopilot.phase !== AUTOPILOT_PHASE.STUCK, `stuck: ${state.autopilot.stuckReason}`);
    controller.advance(STEP_MS);
  }
}

// --- A03 -> A04 ---

test("the A03 exit still needs the encounter and the gate, and now moves the player into A04 in one step", () => {
  const cp05 = currentSave(FIXTURE_CP05).state;
  const opened = {
    progress: { quests: { "CH01-Q001": "completed", "CH01-Q002": "completed", "CH01-Q003": "completed" }, objectiveId: "CH01-OBJ-ENTER-RUINS" },
    flags: { ch01_forest_barrier_found: true, ch01_forest_gate_open: true },
    events: { "CH01-E012": { status: "completed" }, "CH01-E005": { status: "completed" } },
  };
  // Without the won encounter (a test-only state) the exit stays closed.
  const noFight = at(cp05, { x: 927, y: 140 }, {
    ...opened,
    flags: { ...opened.flags, ch01_forest_encounter_done: undefined },
  });
  const flags = { ...noFight.flags };
  delete flags.ch01_forest_encounter_done;
  const blocked = step(deepFreeze({ ...noFight, flags }), [createMoveIntent(1, 0)]);
  assert.equal(blocked.state.progress.areaId, "CH01-A03");
  assert.ok(blocked.events.some((e) => e.type === RULE_EVENT.EXIT_BLOCKED && e.context.detail === "ch01_forest_encounter_done"));

  const { state, events } = step(at(cp05, { x: 944, y: 140 }, opened), []);
  assert.equal(state.progress.areaId, "CH01-A04");
  assert.equal(state.progress.enteredAreaId, "CH01-A04");
  assert.equal(state.progress.stage, "waterway_ruins");
  assert.equal(state.progress.objectiveId, "CH01-OBJ-SEARCH-RUINS");
  assert.deepEqual(state.player, { ...state.player, x: 30, y: 270, facing: "east", moving: false });
  assert.equal(state.progress.quests["CH01-Q004"], undefined, "Q004 starts only on entering A05");
  assert.ok(events.some((e) => e.type === RULE_EVENT.AREA_ENTERED && e.context.areaId === "CH01-A04"));
  assert.equal(isResultStage(state, data), false);
});

test("the retired 0035 stage and objective are gone from the data", () => {
  assert.ok(!data.stages.includes("forest_exit_reached"));
  assert.equal(data.objectives["CH01-OBJ-A03-DONE"], undefined);
  assert.deepEqual(data.stages.slice(0, 7), ["village", "creek_trail", "forest_deep", "waterway_ruins", "source_node", "village_return", "chapter_complete"]);
});

// --- CH01-E003 first perception ---

test("CH01-E003: a plain interact with the core starts the scripted perception; the flag is set by rules after its lines", () => {
  let state = at(CP06, NEAR_CORE);
  const started = step(state, [createInteractIntent()]);
  assert.equal(started.events[0].type, RULE_EVENT.EVENT_STARTED);
  assert.equal(started.events[0].context.eventId, "CH01-E003");
  assert.equal(started.events[0].context.targetId, "CH01-OBS-SOURCE-CORE");
  assert.equal(started.state.flags.ch01_perception_tutorial_done, undefined, "not set before the lines are read");
  state = readAll(started.state);
  assert.deepEqual(state.events["CH01-E003"], { status: "completed" });
  assert.equal(state.flags.ch01_perception_tutorial_done, true);
  // Only a clue: no quest, objective, diversion or gate changes.
  assert.deepEqual(state.progress.quests, CP06.progress.quests);
  assert.equal(state.progress.objectiveId, CP06.progress.objectiveId);
  assert.equal(state.flags.ch01_diversion_aligned, undefined);
  assert.equal(isBodyBlocked(SLUICE.x + SLUICE.w / 2, 270, HALF, A04, state.flags), true);
  assert.ok(getObservedMarkerIds(state, data).has("CH01-A04-CORE"));
  // It can be touched again.
  assert.equal(step(state, [createInteractIntent()]).events[0].context.cause, "review");
});

test("skipping CH01-E003 never soft-locks: the valve, the sluice gate and the A04 exit work without it", () => {
  const skipped = at(CP06, NEAR_VALVE, READY);
  const { state, events } = step(skipped, [createInteractIntent()]);
  assert.ok(events.some((e) => e.type === RULE_EVENT.EVENT_COMPLETED && e.context.eventId === "CH01-E006"));
  assert.equal(state.flags.ch01_diversion_aligned, true);
  assert.equal(state.flags.ch01_perception_tutorial_done, undefined, "a skipped perception is never recorded as done");
  assert.equal(state.events["CH01-E003"], undefined);
  const atExit = step(at(state, { x: 944, y: 270 }), []);
  assert.equal(atExit.state.progress.areaId, "CH01-A05");
  assert.equal(atExit.state.progress.quests["CH01-Q004"], "active");
  // No event, exit or checkpoint requires the perception flag.
  const uses = [
    ...Object.values(data.events).flatMap((e) => [...(e.requires?.flags ?? [])]),
    ...Object.values(data.areas).flatMap((a) => (a.exits ?? []).flatMap((x) => x.requiresFlags ?? [])),
    ...Object.values(data.checkpoints).flatMap((c) => c.requiresFlags ?? []),
  ];
  assert.ok(!uses.includes("ch01_perception_tutorial_done"));
});

// --- CH01-E006 diversion ---

test("CH01-E006: operating the valve aligns the diversion, opens the sluice gate and switches the water decor", () => {
  const before = at(CP06, NEAR_VALVE, READY);
  const { state, events } = step(before, [createInteractIntent()]);
  assert.deepEqual(events.slice(0, 2).map((e) => [e.type, e.context.eventId, e.context.cause]), [
    [RULE_EVENT.EVENT_STARTED, "CH01-E006", "interact"],
    [RULE_EVENT.EVENT_COMPLETED, "CH01-E006", "operated"],
  ]);
  assert.equal(state.flags.ch01_diversion_aligned, true);
  assert.equal(state.progress.objectiveId, "CH01-OBJ-GO-NODE");
  const inGate = { x: SLUICE.x + SLUICE.w / 2, y: 270 };
  assert.equal(isBodyBlocked(inGate.x, inGate.y, HALF, A04, before.flags), true);
  assert.equal(isBodyBlocked(inGate.x, inGate.y, HALF, A04, state.flags), false);
  const shown = (flags) => A04.decor.filter((d) => d.kind === "water" && isDecorShown(d, flags)).length;
  const waste = A04.decor.find((d) => d.hideWhenFlag === "ch01_diversion_aligned" && d.kind === "water");
  const toNode = A04.decor.find((d) => d.showWhenFlag === "ch01_diversion_aligned" && d.kind === "water");
  assert.equal(isDecorShown(waste, before.flags), true);
  assert.equal(isDecorShown(toNode, before.flags), false);
  assert.equal(isDecorShown(waste, state.flags), false);
  assert.equal(isDecorShown(toNode, state.flags), true);
  assert.equal(shown(before.flags), shown(state.flags), "the faint flow is redirected, not created");
  assert.ok(getObservedMarkerIds(state, data).has("CH01-A04-VALVE"));
  assert.equal(step(state, [createInteractIntent()]).events[0].context.reason, "already_completed");
});

test("without the diversion the A04 exit stays closed and the walk to it cannot pass the sluice gate", () => {
  const blocked = step(at(CP06, { x: 927, y: 270 }), [createMoveIntent(1, 0)]);
  assert.equal(blocked.state.progress.areaId, "CH01-A04");
  assert.ok(blocked.events.some((e) => e.type === RULE_EVENT.EXIT_BLOCKED && e.context.detail === "ch01_diversion_aligned"));
  let state = at(CP06, NEAR_VALVE, { autopilot: { stepIndex: stepOf("CH01-A04-PLAN", "CH01-A04-R03"), routeId: "CH01-A04-R03", waypointIndex: 0, bestDistance: null, stallSteps: 0, phase: AUTOPILOT_PHASE.RUNNING } });
  for (let i = 0; state.autopilot.phase !== AUTOPILOT_PHASE.STUCK; i += 1) {
    assert.ok(i < 60 * 30, "never reported stuck");
    state = tick(state).state;
    assert.ok(state.player.x <= SLUICE.x - HALF, "crossed the closed sluice gate");
  }
  assert.match(state.autopilot.stuckReason, new RegExp(`^${STUCK_REASON.NO_PROGRESS}`));
});

// --- CH01-E007 node restoration ---

test("CH01-E007 is rejected with a readable reason while the diversion is not aligned (test-only state in A05)", () => {
  const flags = { ...CP07.flags };
  delete flags.ch01_diversion_aligned;
  const noDiversion = deepFreeze({ ...at(CP07, NEAR_NODE), flags, events: { ...CP07.events } });
  const { state, events } = step(noDiversion, [createInteractIntent()]);
  assert.equal(events[0].type, RULE_EVENT.INTERACTION_REJECTED);
  assert.equal(events[0].context.eventId, "CH01-E007");
  assert.equal(events[0].context.reason, "precondition");
  assert.match(events[0].context.detail, /ch01_diversion_aligned/);
  assert.equal(state.flags.ch01_node_stabilized, undefined);
  assert.equal(state.progress.quests["CH01-Q004"], "active");
  // The autopilot reports it once and never resends the interaction.
  let run = deepFreeze({ ...noDiversion, autopilot: { ...noDiversion.autopilot, stepIndex: 1, routeId: null, waypointIndex: 0, bestDistance: null } });
  const first = tick(run);
  assert.deepEqual(first.intents.map((i) => i.type), ["interact"]);
  run = tick(first.state).state;
  assert.equal(run.autopilot.phase, AUTOPILOT_PHASE.STUCK);
  assert.match(run.autopilot.stuckReason, new RegExp(`^${STUCK_REASON.INTERACTION_REJECTED}:precondition .*ch01_diversion_aligned`));
  for (let i = 0; i < 10; i += 1) {
    const next = tick(run);
    assert.deepEqual(next.intents, []);
    run = next.state;
  }
});

test("CH01-E007: out of range is a normal interaction rejection, not an extra gameplay condition", () => {
  const far = step(at(CP07, { x: 300, y: 272 }), [createInteractIntent()]);
  assert.equal(far.events[0].context.reason, "too_far");
  assert.deepEqual(data.events["CH01-E007"].requires, { quests: {}, flags: ["ch01_diversion_aligned"], flagsNot: ["ch01_node_stabilized"] });
});

test("CH01-E007: with the diversion aligned a normal interaction stabilizes the node; feedback follows the real flag", () => {
  const before = at(CP07, NEAR_NODE);
  const { state, events } = step(before, [createInteractIntent()]);
  assert.ok(events.some((e) => e.type === RULE_EVENT.EVENT_COMPLETED && e.context.eventId === "CH01-E007"));
  assert.equal(state.flags.ch01_node_stabilized, true);
  assert.equal(state.progress.quests["CH01-Q004"], "completed");
  assert.equal(state.progress.objectiveId, "CH01-OBJ-LEAVE-NODE");
  assert.equal(state.progress.quests["CH01-Q005"], undefined);
  assert.ok(getObservedMarkerIds(state, data).has("CH01-A05-NODE"));
  assert.ok(!getObservedMarkerIds(before, data).has("CH01-A05-NODE"));
  const outflow = A05.decor.filter((d) => d.showWhenFlag === "ch01_node_stabilized");
  assert.ok(outflow.length > 0 && outflow.every((d) => !isDecorShown(d, before.flags) && isDecorShown(d, state.flags)));
  // Only a local loop: the upstream channel stays dry (no decor of it depends on any flag).
  const upstream = A05.decor.find((d) => d.label === "上游水道（仍干涸）");
  assert.ok(upstream && upstream.showWhenFlag === undefined && upstream.hideWhenFlag === undefined);
  assert.equal(step(state, [createInteractIntent()]).events[0].context.reason, "already_completed");
});

test("the A05 exit needs the stabilized node and enters A06 without completing the chapter", () => {
  const blocked = step(at(CP07, { x: 927, y: 272 }), [createMoveIntent(1, 0)]);
  assert.equal(blocked.state.progress.stage, "source_node");
  assert.ok(blocked.events.some((e) => e.type === RULE_EVENT.EXIT_BLOCKED && e.context.detail === "ch01_node_stabilized"));
  const restored = step(at(CP07, NEAR_NODE), [createInteractIntent()]).state;
  const { state } = step(at(restored, { x: 944, y: 272 }), []);
  assert.equal(state.progress.stage, "village_return");
  assert.equal(state.progress.areaId, "CH01-A06");
  assert.equal(isResultStage(state, data), false);
  assert.equal(state.flags.ch01_completed, undefined);
  assert.equal(state.flags.ch01_returned_to_village, true);
  assert.equal(state.progress.quests["CH01-Q005"], "active");
});

// --- Checkpoints and saves ---

test("CP06 and CP07 saves round-trip, and restoring them runs on to the A05 end", () => {
  for (const [text, area] of [[FIXTURE_CP06, "CH01-A04"], [FIXTURE_CP07, "CH01-A05"]]) {
    const { controller } = newController();
    assert.deepEqual(controller.importSave(text), { ok: true, persisted: true });
    assert.equal(controller.exportSave().text, JSON.stringify(currentSave(text), null, 2));
    assert.equal(controller.getSnapshot().state.progress.areaId, area);
    runToEnd(controller);
    const { state } = controller.getSnapshot();
    assert.equal(state.progress.stage, "chapter_complete");
    assert.equal(state.flags.ch01_node_stabilized, true);
    assert.equal(state.progress.quests["CH01-Q004"], "completed");
  }
});

test("the CP06 save is before both A04 events; the CP07 save has the diversion, Q004 active and the node not restored", () => {
  assert.equal(CP06.progress.checkpointId, "CH01-CP06");
  assert.equal(CP06.progress.stage, "waterway_ruins");
  assert.equal(CP06.events["CH01-E003"], undefined);
  assert.equal(CP06.events["CH01-E006"], undefined);
  assert.deepEqual([CP06.autopilot.planId, CP06.autopilot.stepIndex], ["CH01-A04-PLAN", 0]);
  assert.equal(CP07.progress.checkpointId, "CH01-CP07");
  assert.equal(CP07.progress.stage, "source_node");
  assert.equal(CP07.flags.ch01_diversion_aligned, true);
  assert.equal(CP07.flags.ch01_node_stabilized, undefined);
  assert.equal(CP07.progress.quests["CH01-Q004"], "active");
  assert.deepEqual([CP07.autopilot.planId, CP07.autopilot.stepIndex], ["CH01-A05-PLAN", 0]);
  for (const id of ["CH01-CP06", "CH01-CP07"]) {
    const c = data.checkpoints[id];
    assert.equal(isBodyBlocked(c.position.x, c.position.y, HALF, data.areas[c.areaId]), false);
  }
});

test("importing the CP07 save twice and restoring again repeats nothing: one restoration, one Q004 completion", () => {
  const { controller, logger } = newController();
  assert.equal(controller.importSave(FIXTURE_CP07).ok, true);
  assert.equal(controller.importSave(FIXTURE_CP07).ok, true);
  assert.ok(controller.restoreFromSave());
  runToEnd(controller);
  const count = (event, id) => logger.entries.filter((e) => e.event === event && (e.context.eventId === id || e.context.questId === id)).length;
  assert.equal(count("event.completed", "CH01-E007"), 1);
  assert.equal(count("quest.completed", "CH01-Q004"), 1);
  assert.equal(count("quest.started", "CH01-Q004"), 0, "Q004 was started before the save, not again");
  assert.equal(count("event.completed", "CH01-E006"), 0);
});

function assertRejected(save, code, what) {
  assert.throws(() => validateSave(save, data), (error) => {
    assert.ok(error instanceof RecoverableError);
    assert.equal(error.code, code);
    if (what !== undefined) assert.equal(error.context.what, what);
    return true;
  });
}

test("save validation rejects A04/A05 contradictions", () => {
  const cp07 = () => currentSave(FIXTURE_CP07);
  validateSave(cp07(), data);

  const noDiversion = cp07();
  delete noDiversion.state.flags.ch01_diversion_aligned;
  assertRejected(noDiversion, SAVE_ERROR.STORY_INCONSISTENT);

  const noQuest = cp07();
  delete noQuest.state.progress.quests["CH01-Q004"];
  assertRejected(noQuest, SAVE_ERROR.STORY_INCONSISTENT, "quest_source");

  const nodeFlagOnly = cp07();
  nodeFlagOnly.state.flags.ch01_node_stabilized = true;
  assertRejected(nodeFlagOnly, SAVE_ERROR.STORY_INCONSISTENT, "flag_without_event");

  const questDoneAlone = cp07();
  questDoneAlone.state.progress.quests["CH01-Q004"] = "completed";
  assertRejected(questDoneAlone, SAVE_ERROR.STORY_INCONSISTENT, "quest_without_event");

  const perceptionFlagOnly = currentSave(FIXTURE_CP06);
  perceptionFlagOnly.state.flags.ch01_perception_tutorial_done = true;
  assertRejected(perceptionFlagOnly, SAVE_ERROR.STORY_INCONSISTENT, "flag_without_event");

  const retiredStage = currentSave(FIXTURE_CP05);
  retiredStage.state.progress.stage = "forest_exit_reached";
  assertRejected(retiredStage, SAVE_ERROR.STORY_INVALID);
});

// --- Data checks for the decor extension and the A04/A05 data ---

test("data checks reject decor flags that are missing, never set by an event, or the same in both fields", () => {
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
    [(c) => { c.areas["CH01-A04"].decor[0].showWhenFlag = "nope"; }, "showWhenFlag flag nope is missing"],
    [(c) => { c.areas["CH01-A05"].decor[0].hideWhenFlag = "nope"; }, "hideWhenFlag flag nope is missing"],
    [(c) => { c.flags.ch01_unused = { id: "ch01_unused", label: "x" }; c.areas["CH01-A04"].decor[0].showWhenFlag = "ch01_unused"; }, "no event sets showWhenFlag flag ch01_unused"],
    [(c) => { Object.assign(c.areas["CH01-A04"].decor[0], { showWhenFlag: "ch01_diversion_aligned", hideWhenFlag: "ch01_diversion_aligned" }); }, "are the same"],
    [(c) => { const steps = c.autopilotPlans["CH01-A04-PLAN"].steps; steps.splice(steps.findIndex((s) => s.kind === "interact" && s.eventId === "CH01-E006"), 1); }, "route CH01-A04-R03 crosses CH01-A04-SLUICE before ch01_diversion_aligned is set"],
    [(c) => { c.areas["CH01-A04"].exits[0].onReach.startQuests = []; c.events["CH01-E006"].onComplete.startQuests = ["CH01-Q004"]; c.events["CH01-E003"].onComplete.startQuests = ["CH01-Q004"]; }, "quest CH01-Q004: started by more than one source"],
  ];
  for (const [mutate, expected] of cases) {
    assert.ok(problemsOf(mutate).some((p) => p.includes(expected)), expected);
  }
});

test("the autopilot takes the first perception in A04 before the valve, all from real state", () => {
  const plan = data.autopilotPlans["CH01-A04-PLAN"];
  // 0093: the main route; the side room steps are detours of the full-content demo only.
  assert.deepEqual(plan.steps.filter((s) => !s.detour).map((s) => s.eventId ?? s.routeId), ["CH01-A04-R01", "CH01-E003", "CH01-A04-R04", "CH01-E018", "CH01-A04-R05", "CH01-E020", "CH01-A04-R02", "CH01-E006", "CH01-A04-R03"]);
  let state = deepFreeze(CP06);
  const seen = [];
  for (let i = 0; i < 60 * 60 && state.progress.areaId === "CH01-A04"; i += 1) {
    const result = tick(state);
    for (const e of result.events) if (e.type === RULE_EVENT.EVENT_COMPLETED) seen.push(e.context.eventId);
    state = result.state;
  }
  assert.deepEqual(seen, ["CH01-E003", "CH01-E018", "CH01-E020", "CH01-E006"]);
  assert.equal(state.progress.areaId, "CH01-A05");
  // The autopilot moves on to the A05 plan on the next step, once rules have put the player in A05.
  assert.equal(state.autopilot.planId, "CH01-A04-PLAN");
  assert.equal(tick(state).state.autopilot.planId, "CH01-A05-PLAN");
});
