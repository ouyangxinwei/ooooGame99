import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createController } from "../../game/app/controller.js";
import { createSaveStore } from "../../game/app/save-store.js";
import { AUTOPILOT_PHASE, STEP_MS } from "../../game/rules/constants.js";
import { createFakeStorage, createRecordingLogger, loadGameData } from "../fixtures/game-data.js";

const data = loadGameData();
const MAX_STEPS = 60 * 60; // one minute of logic; the full A01 run takes about 20 seconds
const FIXTURE_V1 = readFileSync(new URL("../fixtures/saves/v1-ch01-cp02.json", import.meta.url), "utf8");

function newController(storage = createFakeStorage()) {
  const logger = createRecordingLogger();
  const controller = createController({
    data,
    checkpointId: "CH01-CP01",
    seed: data.config.defaultSeed,
    logger,
    saveStore: createSaveStore(storage),
    now: () => "2026-12-20T00:00:00.000Z",
  });
  return { controller, logger, storage };
}

/** Run one step per frame until the plan completes; fail with area, target and reason if it never does. */
function runToEnd(controller) {
  let steps = 0;
  while (controller.getSnapshot().state.autopilot.phase !== AUTOPILOT_PHASE.COMPLETED) {
    const { state } = controller.getSnapshot();
    assert.ok(
      steps < MAX_STEPS && state.autopilot.phase !== AUTOPILOT_PHASE.STUCK,
      `stuck in ${state.progress.areaId} at step ${state.autopilot.stepIndex}, objective ${state.progress.objectiveId}, reason ${state.autopilot.stuckReason}`,
    );
    steps += controller.advance(STEP_MS);
  }
  return steps;
}

test("a new game runs: opening -> walk to Eve -> interact -> dialogue -> quest done -> village exit", () => {
  const { controller, logger } = newController();
  controller.start();
  runToEnd(controller);
  const { state } = controller.getSnapshot();
  assert.deepEqual(state.flags, { ch01_intro_talk_done: true, ch01_investigation_started: true });
  assert.deepEqual(state.events, { "CH01-E001": { status: "completed" }, "CH01-E002": { status: "completed" } });
  assert.deepEqual(state.progress.quests, { "CH01-Q001": "completed" });
  assert.equal(state.progress.stage, "exit_reached");
  assert.equal(state.progress.objectiveId, "CH01-OBJ-A01-DONE");
  const exit = data.areas["CH01-A01"].exits[0].trigger;
  assert.ok(state.player.x >= exit.x && state.player.y >= exit.y && state.player.y < exit.y + exit.h);

  const story = logger.entries
    .filter((e) => ["event.started", "event.completed", "quest.completed", "exit.reached", "dialogue.advanced"].includes(e.event))
    .map((e) => `${e.event}:${e.context.questId ?? e.context.eventId ?? e.context.exitId}${e.event === "dialogue.advanced" ? `#${e.context.lineIndex}` : ""}`);
  assert.deepEqual(story, [
    "event.completed:CH01-E001",
    "event.started:CH01-E002",
    "dialogue.advanced:CH01-E002#0",
    "dialogue.advanced:CH01-E002#1",
    "dialogue.advanced:CH01-E002#2",
    "event.completed:CH01-E002",
    "quest.completed:CH01-Q001",
    "exit.reached:CH01-A01-EXIT-FOREST",
  ]);
  assert.ok(!logger.entries.some((e) => e.event === "interaction.rejected"));
});

test("no save is created during the dialogue; the only save is the plaza checkpoint before it", () => {
  const { controller, storage, logger } = newController();
  controller.start();
  runToEnd(controller);
  assert.equal(storage.writes, 1);
  const saved = JSON.parse(storage.items.get("silent-realm.save"));
  assert.equal(saved.checkpointId, "CH01-CP02");
  assert.deepEqual(saved.state.flags, {});
  const created = logger.entries.findIndex((e) => e.event === "save.created");
  const started = logger.entries.findIndex((e) => e.event === "event.started");
  assert.ok(created < started);
});

test("restoring the plaza save finishes exactly like an uninterrupted run at the same step count", () => {
  const { controller, storage } = newController();
  controller.start();
  let toSave = 0;
  while (controller.getSnapshot().save === null) toSave += controller.advance(STEP_MS);
  const total = toSave + runToEnd(controller) + 30;
  for (let i = 0; i < 30; i += 1) controller.advance(STEP_MS);
  const uninterrupted = controller.getSnapshot().state;

  const reloaded = newController(storage).controller;
  assert.ok(reloaded.restoreFromSave());
  for (let i = 0; i < total - toSave; i += 1) reloaded.advance(STEP_MS);
  assert.deepEqual(reloaded.getSnapshot().state, uninterrupted);
});

test("an imported version 1 save (from 0030) is migrated and runs through the dialogue to the exit", () => {
  const { controller, storage } = newController();
  assert.deepEqual(controller.importSave(FIXTURE_V1), { ok: true, persisted: true });
  assert.equal(JSON.parse(storage.items.get("silent-realm.save")).schemaVersion, 2, "stored migrated");
  runToEnd(controller);
  assert.equal(controller.getSnapshot().state.progress.stage, "exit_reached");
});

test("two identical new games end in exactly the same state", () => {
  const run = () => {
    const { controller } = newController();
    controller.start();
    runToEnd(controller);
    for (let i = 0; i < 10; i += 1) controller.advance(STEP_MS);
    return JSON.stringify(controller.getSnapshot().state);
  };
  assert.equal(run(), run());
});
