import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createController } from "../../game/app/controller.js";
import { createSaveStore } from "../../game/app/save-store.js";
import { AUTOPILOT_PHASE, STEP_MS } from "../../game/rules/constants.js";
import { createFakeStorage, createRecordingLogger, loadGameData } from "../fixtures/game-data.js";

const data = loadGameData();
const MAX_STEPS = 60 * 90; // 90 seconds of logic; the run from A01 to the A02 exit takes about 31 seconds
const FIXTURE_V1 = readFileSync(new URL("../fixtures/saves/v1-ch01-cp02.json", import.meta.url), "utf8");
const FIXTURE_V2 = readFileSync(new URL("../fixtures/saves/v2-ch01-cp02.json", import.meta.url), "utf8");
const FIXTURE_CP03 = readFileSync(new URL("../fixtures/saves/v2-ch01-cp03.json", import.meta.url), "utf8");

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
  // Frames are counted, not steps: after a failure advance() returns 0 and the step count would never grow.
  for (let frame = 0; controller.getSnapshot().state.autopilot.phase !== AUTOPILOT_PHASE.COMPLETED; frame += 1) {
    const { state } = controller.getSnapshot();
    assert.ok(
      frame < MAX_STEPS && state.autopilot.phase !== AUTOPILOT_PHASE.STUCK,
      `stuck in ${state.progress.areaId} at step ${state.autopilot.stepIndex}, objective ${state.progress.objectiveId}, reason ${state.autopilot.stuckReason}`,
    );
    steps += controller.advance(STEP_MS);
  }
  return steps;
}

const STORY_EVENTS = new Set([
  "event.started",
  "event.completed",
  "dialogue.advanced",
  "quest.started",
  "quest.completed",
  "exit.reached",
  "area.exited",
  "area.entered",
  "save.created",
]);
const storyLog = (logger) =>
  logger.entries
    .filter((e) => STORY_EVENTS.has(e.event))
    .map((e) => {
      const id = e.event.startsWith("area.")
        ? e.context.areaId
        : e.context.questId ?? e.context.eventId ?? e.context.exitId ?? e.context.checkpointId;
      return `${e.event}:${id}${e.event === "dialogue.advanced" ? `#${e.context.lineIndex}` : ""}`;
    });

test("a new game runs: village, Eve, village exit -> A02, CP03 save, water trace observation, A02 exit", () => {
  const { controller, logger } = newController();
  controller.start();
  runToEnd(controller);
  const { state } = controller.getSnapshot();
  assert.deepEqual(state.flags, {
    ch01_intro_talk_done: true,
    ch01_investigation_started: true,
    ch01_creek_trace_observed: true,
  });
  assert.deepEqual(state.events, {
    "CH01-E001": { status: "completed" },
    "CH01-E002": { status: "completed" },
    "CH01-E011": { status: "completed" },
  });
  assert.deepEqual(state.progress.quests, { "CH01-Q001": "completed", "CH01-Q002": "active" });
  assert.equal(state.progress.areaId, "CH01-A02");
  assert.equal(state.progress.checkpointId, "CH01-CP03");
  assert.equal(state.progress.stage, "creek_exit_reached");
  assert.equal(state.progress.objectiveId, "CH01-OBJ-A02-DONE");
  assert.equal(state.autopilot.planId, "CH01-A02-PLAN");
  const exit = data.areas["CH01-A02"].exits[0].trigger;
  assert.ok(state.player.x >= exit.x && state.player.y >= exit.y && state.player.y < exit.y + exit.h);

  assert.deepEqual(storyLog(logger), [
    "area.entered:CH01-A01",
    "event.completed:CH01-E001",
    "save.created:CH01-CP02",
    "event.started:CH01-E002",
    "dialogue.advanced:CH01-E002#0",
    "dialogue.advanced:CH01-E002#1",
    "dialogue.advanced:CH01-E002#2",
    "event.completed:CH01-E002",
    "quest.completed:CH01-Q001",
    "exit.reached:CH01-A01-EXIT-FOREST",
    "quest.started:CH01-Q002",
    "area.exited:CH01-A01",
    "area.entered:CH01-A02",
    "save.created:CH01-CP03",
    "event.started:CH01-E011",
    "dialogue.advanced:CH01-E011#0",
    "event.completed:CH01-E011",
    "exit.reached:CH01-A02-EXIT-DEEP-FOREST",
  ]);
  assert.ok(!logger.entries.some((e) => e.event === "interaction.rejected" || e.event === "exit.blocked"));
});

test("the move into A02 happens in one step: area, position, quest and objective together, and no save", () => {
  const { controller, storage } = newController();
  controller.start();
  let before = null;
  for (let i = 0; controller.getSnapshot().state.progress.areaId === "CH01-A01"; i += 1) {
    assert.ok(i < MAX_STEPS, "never moved into A02");
    before = controller.getSnapshot().state;
    controller.advance(STEP_MS);
  }
  const after = controller.getSnapshot().state;
  const spawn = data.areas["CH01-A01"].exits[0].onReach.transition;
  assert.deepEqual(after.player, { x: spawn.position.x, y: spawn.position.y, facing: spawn.facing, moving: false });
  assert.equal(after.progress.enteredAreaId, "CH01-A02");
  assert.equal(after.progress.stage, "creek_trail");
  assert.equal(after.progress.objectiveId, "CH01-OBJ-FOLLOW-CREEK");
  assert.equal(after.progress.quests["CH01-Q002"], "active");
  // The last checkpoint passed is still the plaza one until CH01-CP03; the move itself saves nothing.
  assert.equal(after.progress.checkpointId, "CH01-CP02");
  assert.equal(before.progress.checkpointId, "CH01-CP02");
  assert.equal(storage.writes, 1);
  // Restart from save inside this window goes back to the plaza save in A01.
  assert.ok(controller.restoreFromSave());
  assert.equal(controller.getSnapshot().state.progress.areaId, "CH01-A01");
  assert.equal(controller.getSnapshot().state.progress.checkpointId, "CH01-CP02");
});

test("saves are made only at CH01-CP02 and CH01-CP03, never during a dialogue or an observation", () => {
  const { controller, storage, logger } = newController();
  controller.start();
  runToEnd(controller);
  assert.equal(storage.writes, 2);
  const saved = JSON.parse(storage.items.get("silent-realm.save"));
  assert.equal(saved.checkpointId, "CH01-CP03");
  assert.deepEqual(saved.state.events, { "CH01-E001": { status: "completed" }, "CH01-E002": { status: "completed" } });
  let open = false;
  for (const entry of logger.entries) {
    if (entry.event === "event.started") open = true;
    if (entry.event === "event.completed" && entry.context.eventId !== "CH01-E001") open = false;
    if (entry.event === "save.created") assert.equal(open, false, "a save was made while an event was in progress");
  }
});

test("restoring the plaza or the creek save finishes exactly like an uninterrupted run", () => {
  const { controller, storage } = newController();
  controller.start();
  let steps = 0;
  const savesAt = {};
  for (let frame = 0; controller.getSnapshot().state.autopilot.phase !== AUTOPILOT_PHASE.COMPLETED; frame += 1) {
    assert.ok(frame < MAX_STEPS, "the run never completed");
    steps += controller.advance(STEP_MS);
    const save = controller.getSnapshot().save;
    if (save && !savesAt[save.checkpointId]) savesAt[save.checkpointId] = { steps, text: storage.items.get("silent-realm.save") };
  }
  for (let i = 0; i < 30; i += 1) controller.advance(STEP_MS);
  const total = steps + 30;
  const uninterrupted = controller.getSnapshot().state;

  for (const checkpointId of ["CH01-CP02", "CH01-CP03"]) {
    const restored = newController().controller;
    assert.deepEqual(restored.importSave(savesAt[checkpointId].text), { ok: true, persisted: true });
    for (let i = 0; i < total - savesAt[checkpointId].steps; i += 1) restored.advance(STEP_MS);
    assert.deepEqual(restored.getSnapshot().state, uninterrupted, checkpointId);
  }
});

test("saves from 0030 (schema 1) and 0031 (schema 2) still import and run to the A02 exit", () => {
  for (const text of [FIXTURE_V1, FIXTURE_V2]) {
    const { controller, logger } = newController();
    assert.deepEqual(controller.importSave(text), { ok: true, persisted: true });
    runToEnd(controller);
    const { state } = controller.getSnapshot();
    assert.equal(state.progress.stage, "creek_exit_reached");
    assert.deepEqual(state.events["CH01-E001"], { status: "completed" });
    // The opening event is not run again after restoring.
    assert.ok(!logger.entries.some((e) => e.event === "event.completed" && e.context.eventId === "CH01-E001"));
  }
});

test("the CH01-CP03 save round-trips and runs to the A02 exit", () => {
  const { controller } = newController();
  assert.deepEqual(controller.importSave(FIXTURE_CP03), { ok: true, persisted: true });
  assert.equal(controller.exportSave().text, JSON.stringify(JSON.parse(FIXTURE_CP03), null, 2));
  assert.equal(controller.getSnapshot().state.progress.areaId, "CH01-A02");
  runToEnd(controller);
  assert.equal(controller.getSnapshot().state.progress.stage, "creek_exit_reached");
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

test("the whole run never jumps (except the move into A02) and never overlaps an obstacle", () => {
  const { controller } = newController();
  controller.start();
  const half = data.config.playerHalfSize;
  let previous = controller.getSnapshot().state;
  for (let i = 0; previous.autopilot.phase !== AUTOPILOT_PHASE.COMPLETED; i += 1) {
    assert.ok(i < MAX_STEPS, "the run never completed");
    controller.advance(STEP_MS);
    const state = controller.getSnapshot().state;
    if (state.progress.areaId === previous.progress.areaId) {
      const moved = Math.hypot(state.player.x - previous.player.x, state.player.y - previous.player.y);
      assert.ok(moved <= data.config.playerSpeed / 60 + 1e-9, `jumped ${moved}`);
    }
    for (const o of data.areas[state.progress.areaId].obstacles) {
      const overlaps = state.player.x + half > o.x && state.player.x - half < o.x + o.w
        && state.player.y + half > o.y && state.player.y - half < o.y + o.h;
      assert.equal(overlaps, false, `overlaps ${o.id}`);
    }
    previous = state;
  }
});
