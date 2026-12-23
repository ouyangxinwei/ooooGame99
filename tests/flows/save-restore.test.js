import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createController } from "../../game/app/controller.js";
import { createSaveSlots } from "../../game/app/save-slots.js";
import { createSaveStore } from "../../game/app/save-store.js";
import { RUN_STATUS } from "../../game/core/run-status.js";
import { AUTOPILOT_PHASE, STEP_MS } from "../../game/rules/constants.js";
import { createInteractIntent } from "../../game/rules/intents.js";
import { currentSave, createRecordingLogger, createFakeStorage, loadGameData } from "../fixtures/game-data.js";

const data = loadGameData();
const KEY = "silent-realm.save";
const FIXTURE_V1 = readFileSync(new URL("../fixtures/saves/v1-ch01-cp02.json", import.meta.url), "utf8");
const FIXTURE_V2 = readFileSync(new URL("../fixtures/saves/v2-ch01-cp02.json", import.meta.url), "utf8");
const MAX_STEPS = 60 * 240; // the full run now ends in A05 (0037)

function newController({ storage = createFakeStorage(), logger = createRecordingLogger(), ...more } = {}) {
  let clock = 0;
  const controller = createController({
    data,
    checkpointId: "CH01-CP01",
    seed: data.config.defaultSeed,
    logger,
    saveStore: createSaveStore(storage),
    now: () => new Date(Date.UTC(2026, 11, 20, 0, 0, clock++)).toISOString(),
    ...more,
  });
  return { controller, storage, logger };
}

/** Advance with stepsPerFrame logic steps per frame until the predicate holds; returns logic steps run. */
function runUntil(controller, predicate, stepsPerFrame = 1) {
  let steps = 0;
  while (!predicate(controller.getSnapshot())) {
    assert.ok(steps < MAX_STEPS, "predicate never held");
    steps += controller.advance(STEP_MS * stepsPerFrame);
  }
  return steps;
}

function runSteps(controller, count) {
  for (let i = 0; i < count; i += 1) assert.equal(controller.advance(STEP_MS), 1);
}

const hasSave = (s) => s.save !== null;
const arrived = (s) => s.state.autopilot.phase === AUTOPILOT_PHASE.COMPLETED;
// Next to Eve, on the interact step: past CH01-CP02 and before the next checkpoint (CH01-CP03, 0032).
const atEve = (s) => s.state.autopilot.planId === "CH01-A01-PLAN" && s.state.autopilot.stepIndex === 1;
const savedState = (storage) => JSON.parse(storage.items.get(KEY)).state;
const withoutCreatedAt = (text) => {
  const { createdAt, ...rest } = JSON.parse(text);
  return rest;
};

test("passing CH01-CP02 creates exactly one save holding the state of the triggering step", () => {
  const { controller, storage, logger } = newController();
  controller.start();
  let previousCheckpoint = "CH01-CP01";
  let stateAtTrigger = null;
  // One step per frame, watching for the step whose state first carries CH01-CP02.
  for (let i = 0; i < MAX_STEPS && !stateAtTrigger; i += 1) {
    controller.advance(STEP_MS);
    const { state } = controller.getSnapshot();
    if (state.progress.checkpointId !== previousCheckpoint) stateAtTrigger = state;
  }
  assert.ok(stateAtTrigger, "CH01-CP02 was never reached");
  assert.deepEqual(savedState(storage), stateAtTrigger);
  assert.equal(stateAtTrigger.autopilot.waypointIndex, 1);
  runUntil(controller, atEve);
  assert.equal(storage.writes, 1, "one checkpoint, one save");
  assert.equal(logger.entries.filter((e) => e.event === "save.created").length, 1);
  assert.deepEqual(controller.getSnapshot().save, {
    checkpointId: "CH01-CP02",
    createdAt: "2026-12-20T00:00:00.000Z",
    schemaVersion: 4,
    persisted: true,
  });
});

test("one step per frame and five steps per frame produce the same save", () => {
  const single = newController();
  single.controller.start();
  runUntil(single.controller, hasSave, 1);
  const batched = newController();
  batched.controller.start();
  runUntil(batched.controller, hasSave, 5);
  // The batched frame kept running after the save, so its live state has moved on, but the save has not.
  assert.deepEqual(
    withoutCreatedAt(batched.storage.items.get(KEY)),
    withoutCreatedAt(single.storage.items.get(KEY)),
  );
  assert.notDeepEqual(batched.controller.getSnapshot().state, savedState(batched.storage));
});

test("restart from save restores the saved state and finishes exactly like an uninterrupted run", () => {
  const { controller, storage } = newController();
  controller.start();
  const stepsToSave = runUntil(controller, hasSave);
  const stepsAfter = runUntil(controller, arrived) + 30;
  runSteps(controller, 30);
  const uninterrupted = controller.getSnapshot().state;

  // Reload from local storage (a page refresh): the save is there before starting.
  const reloaded = newController({ storage }).controller;
  assert.equal(reloaded.getSnapshot().runStatus, RUN_STATUS.NOT_STARTED);
  assert.ok(reloaded.restoreFromSave());
  assert.equal(reloaded.getSnapshot().runStatus, RUN_STATUS.RUNNING);
  assert.deepEqual(reloaded.getSnapshot().state, savedState(storage));
  runSteps(reloaded, stepsAfter);
  assert.deepEqual(reloaded.getSnapshot().state, uninterrupted);
  assert.ok(stepsToSave > 0);
});

test("restart from save works again after continuing, and restart from opening keeps the save", () => {
  const { controller, storage } = newController();
  controller.start();
  runUntil(controller, hasSave);
  const save = savedState(storage);
  runUntil(controller, atEve);
  assert.ok(controller.restoreFromSave());
  assert.deepEqual(controller.getSnapshot().state, save);
  controller.restart();
  assert.equal(controller.getSnapshot().state.progress.checkpointId, "CH01-CP01");
  assert.deepEqual(savedState(storage), save);
  assert.notEqual(controller.getSnapshot().save, null);
});

test("without a save, restart from save and export are unavailable", () => {
  const { controller } = newController();
  assert.equal(controller.getSnapshot().save, null);
  assert.equal(controller.restoreFromSave(), false);
  assert.equal(controller.exportSave(), null);
  assert.equal(controller.getSnapshot().runStatus, RUN_STATUS.NOT_STARTED);
});

test("export returns the session save as JSON with a checkpoint file name", () => {
  const { controller, storage } = newController();
  controller.start();
  runUntil(controller, hasSave);
  const exported = controller.exportSave();
  assert.equal(exported.fileName, "silent-realm-save-CH01-CP02.json");
  assert.equal(exported.text, storage.items.get(KEY));
});

test("importing a valid save replaces the whole state, writes it locally and runs", () => {
  const { controller, storage } = newController();
  controller.start();
  runSteps(controller, 10);
  const result = controller.importSave(FIXTURE_V2);
  assert.deepEqual(result, { ok: true, persisted: true });
  assert.deepEqual(controller.getSnapshot().state, currentSave(FIXTURE_V2).state);
  assert.equal(controller.getSnapshot().runStatus, RUN_STATUS.RUNNING);
  assert.equal(storage.items.get(KEY), JSON.stringify(currentSave(FIXTURE_V2), null, 2));
  assert.equal(controller.getSnapshot().notice.kind, "import_ok");
});

test("rejected imports change neither the state, the session save nor the local save", () => {
  const { controller, storage, logger } = newController();
  controller.start();
  runUntil(controller, hasSave);
  runSteps(controller, 20);
  controller.pause();
  const before = controller.getSnapshot();
  const localBefore = storage.items.get(KEY);
  const newer = { ...JSON.parse(FIXTURE_V1), schemaVersion: 99 };
  const mismatched = { ...JSON.parse(FIXTURE_V1), checkpointId: "CH01-CP01" };
  const cases = [
    ["{broken", "save.not_json"],
    [JSON.stringify(newer), "save.version_too_new"],
    [JSON.stringify(mismatched), "save.checkpoint_mismatch"],
    [null, "save.file_read_failed"],
  ];
  for (const [text, code] of cases) {
    assert.deepEqual(controller.importSave(text), { ok: false, code });
    const after = controller.getSnapshot();
    assert.equal(after.state, before.state, `state replaced by a rejected import (${code})`);
    assert.deepEqual(after.save, before.save);
    assert.equal(after.runStatus, RUN_STATUS.PAUSED);
    assert.equal(after.notice.kind, "import_rejected");
    assert.equal(after.notice.code, code);
    assert.equal(storage.items.get(KEY), localBefore);
  }
  const rejected = logger.entries.filter((e) => e.event === "save.import.rejected");
  assert.equal(rejected.length, cases.length);
  assert.ok(rejected.every((e) => e.level === "WARN"));
});

test("when the local write fails the save is session only, still usable, and the old local save stays", () => {
  const storage = createFakeStorage({ [KEY]: FIXTURE_V1 });
  storage.failWrites = true;
  const { controller, logger } = newController({ storage });
  controller.start();
  runUntil(controller, (s) => s.notice?.kind === "write_failed");
  const snapshot = controller.getSnapshot();
  assert.equal(snapshot.save.persisted, false);
  assert.equal(snapshot.state.progress.checkpointId, "CH01-CP02");
  assert.equal(snapshot.notice.kind, "write_failed");
  assert.ok(logger.entries.some((e) => e.event === "save.write.failed" && e.level === "WARN"));
  assert.equal(storage.items.get(KEY), FIXTURE_V1, "a failed write must not change local storage");
  assert.ok(controller.exportSave());
  assert.ok(controller.restoreFromSave());

  // After a refresh only what local storage really holds is available.
  const reloaded = newController({ storage }).controller;
  assert.equal(reloaded.getSnapshot().save.persisted, true);
  assert.equal(reloaded.getSnapshot().save.createdAt, JSON.parse(FIXTURE_V1).createdAt);
  assert.equal(storage.writes, 0);
});

test("an import that cannot be written locally still replaces the state, as a session-only save", () => {
  const storage = createFakeStorage();
  storage.failWrites = true;
  const { controller } = newController({ storage });
  assert.deepEqual(controller.importSave(FIXTURE_V1), { ok: true, persisted: false });
  assert.equal(controller.getSnapshot().notice.kind, "import_ok_session_only");
  assert.equal(controller.getSnapshot().save.persisted, false);
  assert.equal(storage.items.has(KEY), false);
});

test("an invalid local save is reported at start-up, ignored, and overwritten by the next checkpoint save", () => {
  const storage = createFakeStorage({ [KEY]: "{damaged" });
  const { controller, logger } = newController({ storage });
  const snapshot = controller.getSnapshot();
  assert.equal(snapshot.save, null);
  assert.equal(snapshot.notice.kind, "local_invalid");
  assert.ok(logger.entries.some((e) => e.event === "save.local.invalid" && e.level === "WARN" && e.context.code === "save.not_json"));
  assert.equal(storage.items.get(KEY), "{damaged", "start-up must not delete it");
  controller.start();
  runUntil(controller, hasSave);
  assert.equal(JSON.parse(storage.items.get(KEY)).checkpointId, "CH01-CP02");
});

test("unreadable storage at start-up is reported and the game still starts from the opening", () => {
  const storage = createFakeStorage();
  storage.failReads = true;
  const { controller, logger } = newController({ storage });
  assert.equal(controller.getSnapshot().notice.kind, "local_read_failed");
  assert.ok(logger.entries.some((e) => e.event === "save.local.read_failed" && e.level === "WARN"));
  assert.ok(controller.start());
});

test("a state that could not be loaded again is not saved: the player is told and the save before it stays", () => {
  const rich = JSON.parse(readFileSync(new URL("../fixtures/saves/v4-ch02-0.1.66.json", import.meta.url), "utf8"));
  const save = rich.state ? rich : Object.values(rich)[0];
  save.state.player.items["item.coin"] = 1_000_000_000;
  const { controller, storage, logger } = newController();
  assert.equal(controller.importSave(JSON.stringify(save)).ok, true, "the most a save may hold");
  controller.resume();
  runUntil(controller, () => logger.entries.some((e) => e.event === "save.skipped"));
  assert.equal(controller.getSnapshot().notice.kind, "save_skipped");
  const kept = JSON.parse(storage.items.get(KEY));
  assert.equal(kept.state.player.items["item.coin"], 1_000_000_000);
  assert.equal(newController({ storage }).controller.getSnapshot().save.checkpointId, kept.checkpointId, "and it can be loaded");
});

test("a damaged value of any kind refuses a save, also at start-up, and never stops the game", () => {
  const odd = { toString: 1, valueOf: 1 };
  const changes = [
    (s) => { s.state.player.build.weaponId = odd; },
    (s) => { s.state.player.build.weaponId = ["weapon.basic"]; },
    (s) => { s.state.player.build.equipment = { body: odd }; },
    (s) => { s.state.player.build.carriedSkillId = odd; },
    (s) => { s.state.autopilot.phase = odd; },
    (s) => { s.state.autopilot.waypointIndex = odd; },
    (s) => { s.checkpointId = odd; },
    (s) => { s.state.player.items["item.coin"] = 1_000_000_001; },
  ];
  for (const change of changes) {
    const save = currentSave(FIXTURE_V1);
    change(save);
    const { controller, logger } = newController({ storage: createFakeStorage({ [KEY]: JSON.stringify(save) }) });
    assert.equal(controller.getSnapshot().notice.kind, "local_invalid", String(change));
    assert.ok(controller.start());
    assert.equal(controller.importSave(JSON.stringify(save)).ok, false);
    assert.ok(logger.entries.every(({ level }) => level !== "ERROR"), `known damage: ${change}`);
  }
});

test("when checking itself goes wrong, the cause is logged and a copy of the save stays", () => {
  const { skillTree, ...broken } = data;
  assert.ok(skillTree);
  const storage = createFakeStorage({ [KEY]: FIXTURE_V2 });
  const { controller, logger } = newController({ storage, data: broken });
  assert.equal(controller.getSnapshot().notice.kind, "local_invalid");
  const failed = logger.entries.find(({ event }) => event === "save.local.failed");
  assert.equal(failed.level, "ERROR");
  assert.ok(failed.error instanceof TypeError, "the real cause");
  assert.equal(storage.items.get(`${KEY}.unreadable`), FIXTURE_V2);
  assert.equal(storage.items.get(KEY), FIXTURE_V2);
  const slotLogger = createRecordingLogger();
  const slots = createSaveSlots({ storage: createFakeStorage({ [`${KEY}.slot-1`]: FIXTURE_V2 }), keyPrefix: KEY, data: broken, logger: slotLogger });
  assert.deepEqual(slots.list(), [{ code: "save.unexpected" }, null, null]);
  assert.deepEqual(slotLogger.entries.map(({ level, event, error }) => [level, event, error instanceof TypeError]), [["ERROR", "save.slot.failed", true]]);
});

test("every way of a save has its entry in the log", () => {
  const { controller, logger } = newController();
  const said = () => logger.entries.splice(0).filter(({ event }) => event.startsWith("save.")).map(({ level, event }) => `${level} ${event}`);
  controller.start();
  runUntil(controller, hasSave);
  assert.deepEqual(said(), ["INFO save.created", "INFO save.write.succeeded"]);
  assert.equal(controller.getSaveText(), controller.exportSave().text);
  assert.deepEqual(said(), ["INFO save.exported"]);
  controller.importSave(FIXTURE_V1);
  assert.deepEqual(said(), ["INFO save.import.started", "INFO save.migrated", "INFO save.write.succeeded", "INFO save.restored"]);
  controller.restoreFromSave();
  assert.deepEqual(said(), ["INFO save.restored"]);
});

test("a step that fails stops the run with an ERROR; a refused action is logged with its reason", () => {
  const broken = newController({ planInput: () => { throw new Error("no plan"); } });
  broken.controller.start();
  broken.controller.advance(STEP_MS);
  assert.equal(broken.controller.getSnapshot().runStatus, RUN_STATUS.FAILED);
  assert.deepEqual(broken.logger.entries.filter(({ level }) => level === "ERROR").map(({ event, error }) => [event, error.message]), [["loop.step.failed", "no plan"]]);

  const { controller, logger } = newController({ planInput: ({ autopilot }) => ({ intents: [createInteractIntent()], autopilot }) });
  controller.start();
  controller.advance(STEP_MS);
  const refused = logger.entries.find(({ event }) => event === "interaction.rejected");
  assert.equal(refused?.context.reason, "too_far");
});

test("save logs carry identifiers only, never the save or the game state", () => {
  const { controller, logger } = newController();
  controller.start();
  runUntil(controller, hasSave);
  controller.exportSave();
  controller.importSave(FIXTURE_V1);
  controller.importSave("{broken");
  for (const entry of logger.entries.filter((e) => e.event.startsWith("save."))) {
    const text = JSON.stringify(entry.context ?? {});
    assert.ok(!text.includes("\"state\"") && !text.includes("\"player\"") && text.length < 200, `${entry.event} logs too much: ${text}`);
  }
});
