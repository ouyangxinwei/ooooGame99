import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createController } from "../../game/app/controller.js";
import { createSaveStore } from "../../game/app/save-store.js";
import { AUTOPILOT_PHASE, STEP_MS } from "../../game/rules/constants.js";
import { isObstacleOpen } from "../../game/rules/movement.js";
import { currentSave, createFakeStorage, createRecordingLogger, loadGameData } from "../fixtures/game-data.js";

const data = loadGameData();
const MAX_STEPS = 60 * 240; // 240 seconds of logic; the run from A01 to the end of the chapter in A06 takes well under that
const FIXTURE_V1 = readFileSync(new URL("../fixtures/saves/v1-ch01-cp02.json", import.meta.url), "utf8");
const FIXTURE_V2 = readFileSync(new URL("../fixtures/saves/v2-ch01-cp02.json", import.meta.url), "utf8");
const FIXTURE_CP03 = readFileSync(new URL("../fixtures/saves/v2-ch01-cp03.json", import.meta.url), "utf8");
const FIXTURE_CP04 = readFileSync(new URL("../fixtures/saves/v2-ch01-cp04.json", import.meta.url), "utf8");
const FIXTURE_CP05 = readFileSync(new URL("../fixtures/saves/v2-ch01-cp05.json", import.meta.url), "utf8");
const FIXTURE_CP06 = readFileSync(new URL("../fixtures/saves/v2-ch01-cp06.json", import.meta.url), "utf8");
const FIXTURE_CP07 = readFileSync(new URL("../fixtures/saves/v2-ch01-cp07.json", import.meta.url), "utf8");
const FIXTURE_CP08 = readFileSync(new URL("../fixtures/saves/v2-ch01-cp08.json", import.meta.url), "utf8");
const FIXTURE_OLD_CP09 = readFileSync(new URL("../fixtures/saves/v2-ch01-cp09-before-0123.json", import.meta.url), "utf8");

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
  "encounter.started",
  "encounter.completed",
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

test("a new game runs: village, Eve, A02, A03 (encounter, barrier, mechanism), A04 (CP06, perception, CP10, guardian, board, valve), A05 (CP07, node), A06 to the end", () => {
  const { controller, logger } = newController();
  controller.start();
  runToEnd(controller);
  const { state } = controller.getSnapshot();
  assert.deepEqual(state.flags, {
    ch01_intro_talk_done: true,
    ch01_investigation_started: true,
    ch01_creek_trace_observed: true,
    ch01_forest_encounter_done: true,
    ch01_forest_barrier_found: true,
    ch01_forest_gate_open: true,
    ch01_perception_tutorial_done: true,
    ch01_a04_guardian_stopped: true,
    ch01_a04_branch_board_raised: true,
    ch01_diversion_aligned: true,
    ch01_node_stabilized: true,
    ch01_returned_to_village: true,
    ch01_epilogue_talk_done: true,
    ch01_completed: true,
  });
  assert.deepEqual(state.events, {
    "CH01-E001": { status: "completed" },
    "CH01-E002": { status: "completed" },
    "CH01-E011": { status: "completed" },
    "CH01-E004": { status: "completed" },
    "CH01-E012": { status: "completed" },
    "CH01-E005": { status: "completed" },
    "CH01-E003": { status: "completed" },
    "CH01-E018": { status: "completed" },
    "CH01-E020": { status: "completed" },
    "CH01-E006": { status: "completed" },
    "CH01-E007": { status: "completed" },
    "CH01-E008": { status: "completed" },
    "CH01-E009": { status: "completed" },
    "CH01-E010": { status: "completed" },
  });
  assert.deepEqual(state.world, {});
  // All five quests are completed and the objective says that chapter 2 does not exist yet.
  assert.deepEqual(state.progress.quests, {
    "CH01-Q001": "completed",
    "CH01-Q002": "completed",
    "CH01-Q003": "completed",
    "CH01-Q004": "completed",
    "CH01-Q005": "completed",
  });
  assert.equal(state.progress.areaId, "CH01-A06");
  assert.equal(state.progress.chapterId, "CH01");
  assert.equal(state.progress.checkpointId, "CH01-CP11");
  assert.equal(state.progress.stage, "chapter_complete");
  assert.equal(data.stageInfo[state.progress.stage].result, true);
  assert.equal(state.progress.objectiveId, "CH01-OBJ-CHAPTER-DONE");
  assert.match(data.objectives[state.progress.objectiveId].label, /第二章尚未实现/);
  assert.equal(state.autopilot.planId, "CH01-A06-PLAN");
  const exit = data.areas["CH01-A06"].exits[0].trigger;
  assert.ok(state.player.x >= exit.x && state.player.x < exit.x + exit.w && state.player.y >= exit.y && state.player.y < exit.y + exit.h);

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
    "area.exited:CH01-A02",
    "area.entered:CH01-A03",
    "save.created:CH01-CP04",
    "event.started:CH01-E004",
    "encounter.started:CH01-E004",
    "encounter.completed:CH01-E004",
    "event.completed:CH01-E004",
    "save.created:CH01-CP05",
    "event.started:CH01-E012",
    "dialogue.advanced:CH01-E012#0",
    "event.completed:CH01-E012",
    "quest.completed:CH01-Q002",
    "quest.started:CH01-Q003",
    "event.started:CH01-E005",
    "event.completed:CH01-E005",
    "quest.completed:CH01-Q003",
    "exit.reached:CH01-A03-EXIT-RUINS",
    "area.exited:CH01-A03",
    "area.entered:CH01-A04",
    "save.created:CH01-CP06",
    "event.started:CH01-E003",
    "dialogue.advanced:CH01-E003#0",
    "dialogue.advanced:CH01-E003#1",
    "event.completed:CH01-E003",
    "save.created:CH01-CP10",
    "event.started:CH01-E018",
    "encounter.started:CH01-E018",
    "encounter.completed:CH01-E018",
    "event.completed:CH01-E018",
    "event.started:CH01-E020",
    "event.completed:CH01-E020",
    "event.started:CH01-E006",
    "event.completed:CH01-E006",
    "exit.reached:CH01-A04-EXIT-NODE",
    "quest.started:CH01-Q004",
    "area.exited:CH01-A04",
    "area.entered:CH01-A05",
    "save.created:CH01-CP07",
    "event.started:CH01-E007",
    "event.completed:CH01-E007",
    "quest.completed:CH01-Q004",
    "exit.reached:CH01-A05-EXIT-RETURN",
    "quest.started:CH01-Q005",
    "area.exited:CH01-A05",
    "area.entered:CH01-A06",
    "event.completed:CH01-E008",
    "save.created:CH01-CP08",
    "save.created:CH01-CP09",
    "event.started:CH01-E009",
    "dialogue.advanced:CH01-E009#0",
    "dialogue.advanced:CH01-E009#1",
    "dialogue.advanced:CH01-E009#2",
    // 0088: the approved epilogue CH01-DLG-002 has four lines.
    "dialogue.advanced:CH01-E009#3",
    // 0176: two more, about the water trace seen in A02.
    "dialogue.advanced:CH01-E009#4",
    "dialogue.advanced:CH01-E009#5",
    "event.completed:CH01-E009",
    // Back past the same checkpoint: what happened since is saved too.
    "save.created:CH01-CP09",
    "event.started:CH01-E010",
    "dialogue.advanced:CH01-E010#0",
    "event.completed:CH01-E010",
    "quest.completed:CH01-Q005",
    "save.created:CH01-CP11",
    "exit.reached:CH01-A06-EXIT-UPSTREAM",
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
  assert.deepEqual(after.player, { ...after.player, x: spawn.position.x, y: spawn.position.y, facing: spawn.facing, moving: false });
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

test("saves are made only at checkpoints, never during a dialogue, an observation or the encounter", () => {
  const { controller, storage, logger } = newController();
  controller.start();
  runToEnd(controller);
  assert.equal(storage.writes, 11);
  assert.deepEqual(
    logger.entries.filter((e) => e.event === "save.created").map((e) => e.context.checkpointId),
    ["CH01-CP02", "CH01-CP03", "CH01-CP04", "CH01-CP05", "CH01-CP06", "CH01-CP10", "CH01-CP07", "CH01-CP08", "CH01-CP09", "CH01-CP09", "CH01-CP11"],
  );
  // The last save holds the finished chapter.
  const saved = JSON.parse(storage.items.get("silent-realm.save"));
  assert.equal(saved.checkpointId, "CH01-CP11");
  assert.equal(saved.state.progress.stage, "village_return");
  assert.equal(saved.state.progress.objectiveId, "CH01-OBJ-GO-UPSTREAM");
  assert.deepEqual(saved.state.progress.quests, {
    "CH01-Q001": "completed",
    "CH01-Q002": "completed",
    "CH01-Q003": "completed",
    "CH01-Q004": "completed",
    "CH01-Q005": "completed",
  });
  assert.equal(saved.state.flags.ch01_diversion_aligned, true);
  assert.equal(saved.state.flags.ch01_perception_tutorial_done, true);
  assert.equal(saved.state.flags.ch01_node_stabilized, true);
  assert.equal(saved.state.events["CH01-E007"].status, "completed");
  assert.deepEqual(saved.state.world, {});
  let open = false;
  for (const entry of logger.entries) {
    if (entry.event === "event.started") open = true;
    if (entry.event === "event.completed" && entry.context.eventId !== "CH01-E001") open = false;
    if (entry.event === "save.created") assert.equal(open, false, "a save was made while an event was in progress");
  }
});

test("restoring any checkpoint save (CP02 to CP11) finishes exactly like an uninterrupted run", () => {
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

  const all = ["CH01-CP02", "CH01-CP03", "CH01-CP04", "CH01-CP05", "CH01-CP06", "CH01-CP10", "CH01-CP07", "CH01-CP08", "CH01-CP09", "CH01-CP11"];
  assert.deepEqual(Object.keys(savesAt), all);
  for (const checkpointId of all) {
    const restored = newController().controller;
    assert.deepEqual(restored.importSave(savesAt[checkpointId].text), { ok: true, persisted: true });
    for (let i = 0; i < total - savesAt[checkpointId].steps; i += 1) restored.advance(STEP_MS);
    assert.deepEqual(restored.getSnapshot().state, uninterrupted, checkpointId);
  }
});

test("saves from 0030 (schema 1), 0031, 0032, 0035 and 0038 import and run through the encounter, A04, A05 and A06 to the end", () => {
  for (const text of [FIXTURE_V1, FIXTURE_V2, FIXTURE_CP03, FIXTURE_CP04, FIXTURE_CP05, FIXTURE_CP06, FIXTURE_CP07, FIXTURE_CP08, FIXTURE_OLD_CP09]) {
    const { controller, logger } = newController();
    assert.deepEqual(controller.importSave(text), { ok: true, persisted: true });
    runToEnd(controller);
    const { state } = controller.getSnapshot();
    assert.equal(state.progress.stage, "chapter_complete");
    assert.equal(state.flags.ch01_node_stabilized, true);
    assert.deepEqual(state.events["CH01-E001"], { status: "completed" });
    // These versions had no encounter: it is fought under the current rules.
    assert.deepEqual(state.events["CH01-E004"], { status: "completed" });
    assert.equal(state.flags.ch01_forest_encounter_done, true);
    assert.deepEqual(state.world, {});
    assert.equal(controller.getSnapshot().save.checkpointId, "CH01-CP11");
    // The opening event is not run again after restoring.
    assert.ok(!logger.entries.some((e) => e.event === "event.completed" && e.context.eventId === "CH01-E001"));
  }
});

test("a valid CP07 save that skipped E003 can finish without inventing perception", () => {
  const save = JSON.parse(FIXTURE_CP07);
  delete save.state.events["CH01-E003"];
  delete save.state.flags.ch01_perception_tutorial_done;
  const { controller, logger } = newController();
  assert.deepEqual(controller.importSave(JSON.stringify(save)), { ok: true, persisted: true });
  runToEnd(controller);
  const { state } = controller.getSnapshot();
  assert.equal(state.progress.stage, "chapter_complete");
  assert.equal(state.flags.ch01_completed, true);
  assert.equal(state.events["CH01-E003"], undefined);
  assert.ok(!logger.entries.some((e) => e.event === "event.completed" && e.context.eventId === "CH01-E003"));
});

test("the CH01-CP03 save (0032) round-trips and runs to the end of the chapter", () => {
  const { controller } = newController();
  assert.deepEqual(controller.importSave(FIXTURE_CP03), { ok: true, persisted: true });
  assert.equal(controller.exportSave().text, JSON.stringify(currentSave(FIXTURE_CP03), null, 2));
  assert.equal(controller.getSnapshot().state.progress.areaId, "CH01-A02");
  runToEnd(controller);
  assert.equal(controller.getSnapshot().state.progress.stage, "chapter_complete");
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

test("the whole run never jumps (except the area moves); neither player nor enemy overlaps an obstacle that blocks at that time", () => {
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
    const enemy = state.world.encounter?.enemies[0];
    const before = previous.world.encounter?.enemies[0];
    const enemyType = enemy ? data.enemyTypes[enemy.typeId] : null;
    if (enemy && before) {
      const moved = Math.hypot(enemy.x - before.x, enemy.y - before.y);
      assert.ok(moved <= enemyType.speed / 60 + 1e-9, `enemy jumped ${moved}`);
    }
    for (const o of data.areas[state.progress.areaId].obstacles) {
      if (isObstacleOpen(o, state.flags)) continue;
      const overlaps = (x, y, h) => x + h > o.x && x - h < o.x + o.w && y + h > o.y && y - h < o.y + o.h;
      assert.equal(overlaps(state.player.x, state.player.y, half), false, `overlaps ${o.id}`);
      if (enemy) assert.equal(overlaps(enemy.x, enemy.y, enemyType.halfSize), false, `enemy overlaps ${o.id}`);
    }
    previous = state;
  }
});
