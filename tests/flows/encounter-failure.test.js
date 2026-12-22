import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { NOTICE, createController } from "../../game/app/controller.js";
import { createSaveStore } from "../../game/app/save-store.js";
import { RUN_STATUS } from "../../game/core/run-status.js";
import { AUTOPILOT_PHASE, STEP_MS } from "../../game/rules/constants.js";
import { SAVE_ERROR } from "../../game/save/save-errors.js";
import { validateSave } from "../../game/save/save-validation.js";
import { currentSave, createFakeStorage, createRecordingLogger, loadGameData, withChanges } from "../fixtures/game-data.js";

const data = loadGameData();
const FIXTURE_CP04 = readFileSync(new URL("../fixtures/saves/v2-ch01-cp04.json", import.meta.url), "utf8");
const FIXTURE_CP05 = readFileSync(new URL("../fixtures/saves/v2-ch01-cp05.json", import.meta.url), "utf8");
const CP04_STATE = currentSave(FIXTURE_CP04).state;

// Test data in which the player always loses: one hit kills, and the windup is too short to step out.
const MUST_FAIL = withChanges((c) => {
  c.config.combat.playerHp = 1;
  c.enemyTypes["CH01-ENEMY-MELEE"].windupSteps = 2;
});

function newController(d = data, storage = createFakeStorage()) {
  const logger = createRecordingLogger();
  const controller = createController({
    data: d,
    checkpointId: "CH01-CP01",
    seed: d.config.defaultSeed,
    logger,
    saveStore: createSaveStore(storage),
    now: () => "2026-12-20T00:00:00.000Z",
  });
  return { controller, logger, storage };
}

/** Import the CP04 save into a must-fail controller and step until the failure is pending. */
function failFromCp04(d = MUST_FAIL) {
  const made = newController(d);
  assert.deepEqual(made.controller.importSave(FIXTURE_CP04), { ok: true, persisted: true });
  for (let i = 0; !made.controller.getSnapshot().restartPending; i += 1) {
    assert.ok(i < 60 * 30, "the encounter never failed");
    made.controller.advance(STEP_MS);
  }
  return made;
}

const count = (logger, event) => logger.entries.filter((e) => e.event === event).length;
const restores = (logger) => logger.entries.filter((e) => e.event === "save.restored" && e.context.source === "encounter_failed").length;

test("a failure shows on the state, then before the next step the run restarts at the nearest save (CP04), running", () => {
  const { controller, logger } = failFromCp04();
  const failed = controller.getSnapshot();
  assert.equal(failed.state.world.encounter.status, "failed");
  assert.equal(failed.runStatus, RUN_STATUS.RUNNING, "a failed encounter is not a run error");
  assert.equal(count(logger, "encounter.failed"), 1);
  // Restore only, without the next step: compare with the exact CP04 save.
  controller.pause();
  controller.restoreFromSave();
  const restored = controller.getSnapshot();
  assert.deepEqual(restored.state, CP04_STATE);
  assert.deepEqual(restored.state.world, {}, "the enemy is back to its start: no encounter state");
  assert.equal(restored.restartPending, false);
  assert.equal(restored.runStatus, RUN_STATUS.RUNNING);
});

test("the automatic restart happens once, before the next logic step, with a notice", () => {
  const { controller, logger } = failFromCp04();
  controller.advance(STEP_MS);
  const after = controller.getSnapshot();
  assert.equal(after.restartPending, false);
  assert.equal(after.runStatus, RUN_STATUS.RUNNING);
  assert.deepEqual(after.state.world, {});
  assert.equal(after.state.progress.checkpointId, "CH01-CP04");
  assert.equal(after.notice.kind, NOTICE.ENCOUNTER_RESTARTED);
  for (let i = 0; i < 5; i += 1) controller.advance(STEP_MS);
  assert.equal(restores(logger), 1);
});

test("failing again and again never soft-locks: each failure restarts once, at CP04", () => {
  const { controller, logger } = failFromCp04();
  for (let round = 2; round <= 3; round += 1) {
    controller.advance(STEP_MS);
    for (let i = 0; !controller.getSnapshot().restartPending; i += 1) {
      assert.ok(i < 60 * 30, `round ${round} never failed`);
      controller.advance(STEP_MS);
    }
    assert.equal(count(logger, "encounter.failed"), round);
    assert.equal(restores(logger), round - 1);
  }
  controller.advance(STEP_MS);
  assert.equal(restores(logger), 3);
  assert.equal(controller.getSnapshot().runStatus, RUN_STATUS.RUNNING);
});

test("paused right after the failure: nothing restarts until resume; then it restarts and runs", () => {
  const { controller, logger } = failFromCp04();
  assert.ok(controller.pause());
  for (let i = 0; i < 10; i += 1) controller.advance(STEP_MS);
  assert.equal(controller.getSnapshot().restartPending, true);
  assert.equal(controller.getSnapshot().state.world.encounter.status, "failed");
  assert.equal(restores(logger), 0);
  assert.ok(controller.resume());
  controller.advance(STEP_MS);
  assert.equal(restores(logger), 1);
  assert.equal(controller.getSnapshot().runStatus, RUN_STATUS.RUNNING);
  assert.equal(controller.getSnapshot().restartPending, false);
});

test("the player's restart from save at the same time as the failure restart has the same result, once", () => {
  const auto = failFromCp04();
  auto.controller.advance(STEP_MS);
  const manual = failFromCp04();
  assert.ok(manual.controller.restoreFromSave());
  manual.controller.advance(STEP_MS);
  assert.deepEqual(manual.controller.getSnapshot().state, auto.controller.getSnapshot().state);
  for (let i = 0; i < 5; i += 1) manual.controller.advance(STEP_MS);
  assert.equal(restores(manual.logger), 0, "the pending restart was cleared by the player's restart");
  assert.equal(count(manual.logger, "save.restored"), 2, "the import, then the player's restart");
});

test("restart from opening and import after a failure leave no encounter, no pending restart", () => {
  const a = failFromCp04();
  assert.ok(a.controller.restart());
  assert.equal(a.controller.getSnapshot().restartPending, false);
  assert.deepEqual(a.controller.getSnapshot().state.world, {});
  assert.equal(a.controller.getSnapshot().state.progress.checkpointId, "CH01-CP01");
  const b = failFromCp04();
  assert.equal(b.controller.importSave(FIXTURE_CP05).ok, true);
  assert.equal(b.controller.getSnapshot().restartPending, false);
  assert.deepEqual(b.controller.getSnapshot().state.world, {});
  b.controller.advance(STEP_MS);
  assert.equal(restores(b.logger), 0);
});

test("without any save the failure restarts from the opening", () => {
  const logger = createRecordingLogger();
  // Started at CP04 with no save store: no session save exists.
  const started = createController({ data: MUST_FAIL, checkpointId: "CH01-CP04", seed: 1, logger, saveStore: null, now: () => "t" });
  started.start();
  for (let i = 0; !started.getSnapshot().restartPending; i += 1) {
    assert.ok(i < 60 * 30, "never failed");
    started.advance(STEP_MS);
  }
  assert.equal(started.getSnapshot().save, null);
  started.advance(STEP_MS);
  assert.ok(logger.entries.some((e) => e.event === "game.restarted" && e.context.cause === "encounter_failed"));
  assert.deepEqual(started.getSnapshot().state.world, {});
  assert.equal(started.getSnapshot().state.progress.checkpointId, "CH01-CP04");
  assert.equal(started.getSnapshot().runStatus, RUN_STATUS.RUNNING);
});

test("after a failure the restored CP04 save, played with normal numbers, wins and runs on to the A05 end", () => {
  const failed = failFromCp04();
  failed.controller.advance(STEP_MS);
  const text = failed.controller.exportSave().text;
  const { controller } = newController();
  assert.equal(controller.importSave(text).ok, true);
  for (let frame = 0; controller.getSnapshot().state.autopilot.phase !== AUTOPILOT_PHASE.COMPLETED; frame += 1) {
    assert.ok(frame < 60 * 180 && controller.getSnapshot().state.autopilot.phase !== AUTOPILOT_PHASE.STUCK, "did not reach the exit");
    controller.advance(STEP_MS);
  }
  assert.equal(controller.getSnapshot().state.progress.stage, "chapter_complete");
});

test("no save is ever created while the encounter runs or has failed", () => {
  const { controller, logger } = failFromCp04();
  controller.advance(STEP_MS);
  assert.equal(count(logger, "save.created"), 0);
  assert.equal(count(logger, "save.skipped"), 0);
});

// --- CH01-CP05 saves (0036 decision 6, section 4 item 9) ---

test("the CP05 save round-trips and runs to the A05 end", () => {
  const { controller } = newController();
  assert.deepEqual(controller.importSave(FIXTURE_CP05), { ok: true, persisted: true });
  assert.equal(controller.exportSave().text, JSON.stringify(currentSave(FIXTURE_CP05), null, 2));
  for (let frame = 0; controller.getSnapshot().state.autopilot.phase !== AUTOPILOT_PHASE.COMPLETED; frame += 1) {
    assert.ok(frame < 60 * 180 && controller.getSnapshot().state.autopilot.phase !== AUTOPILOT_PHASE.STUCK, "did not reach the exit");
    controller.advance(STEP_MS);
  }
  assert.equal(controller.getSnapshot().state.progress.stage, "chapter_complete");
});

test("CP05 saves need the won encounter; other legal A03 progress is accepted; world must be empty", () => {
  const base = currentSave(FIXTURE_CP05);
  const variant = (mutate) => {
    const save = structuredClone(base);
    mutate(save.state);
    return save;
  };
  // Barrier found (CH01-Q002 completed, CH01-Q003 started) and even the gate opened: legal, accepted.
  const found = variant((s) => {
    s.flags.ch01_forest_barrier_found = true;
    s.events["CH01-E012"] = { status: "completed" };
    s.progress.quests = { "CH01-Q001": "completed", "CH01-Q002": "completed", "CH01-Q003": "active" };
    s.progress.objectiveId = "CH01-OBJ-OPEN-GATE";
  });
  assert.doesNotThrow(() => validateSave(found, data));
  const opened = variant((s) => {
    Object.assign(s.flags, { ch01_forest_barrier_found: true, ch01_forest_gate_open: true });
    Object.assign(s.events, { "CH01-E012": { status: "completed" }, "CH01-E005": { status: "completed" } });
    s.progress.quests = { "CH01-Q001": "completed", "CH01-Q002": "completed", "CH01-Q003": "completed" };
    s.progress.objectiveId = "CH01-OBJ-ENTER-RUINS";
  });
  assert.doesNotThrow(() => validateSave(opened, data));
  const rejects = (mutate, code, what) =>
    assert.throws(() => validateSave(variant(mutate), data), (e) => e.code === code && (what === undefined || e.context.what === what));
  rejects((s) => { delete s.flags.ch01_forest_encounter_done; delete s.events["CH01-E004"]; }, SAVE_ERROR.STORY_INCONSISTENT, "checkpoint_flags");
  rejects((s) => { delete s.events["CH01-E004"]; }, SAVE_ERROR.STORY_INCONSISTENT, "flag_without_event");
  rejects((s) => { delete s.flags.ch01_forest_encounter_done; }, SAVE_ERROR.STORY_INCONSISTENT, "event_flags");
  rejects((s) => { s.events["CH01-E004"] = { status: "in_progress" }; }, SAVE_ERROR.EVENT_IN_PROGRESS);
  rejects((s) => { s.world = { encounter: { id: "CH01-ENC-FOREST", status: "active" } }; }, SAVE_ERROR.INVALID_TYPE);
});

test("importing a save with a running encounter in world is rejected and changes nothing", () => {
  const { controller } = newController();
  const before = controller.getSnapshot().state;
  const save = currentSave(FIXTURE_CP04);
  save.state.world = { encounter: { id: "CH01-ENC-FOREST", status: "active" } };
  const result = controller.importSave(JSON.stringify(save));
  assert.equal(result.ok, false);
  assert.equal(result.code, SAVE_ERROR.INVALID_TYPE);
  assert.equal(controller.getSnapshot().state, before);
});
