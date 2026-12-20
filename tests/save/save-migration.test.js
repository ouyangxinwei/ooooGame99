import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { RecoverableError } from "../../game/core/errors.js";
import { readSaveText, saveToText } from "../../game/save/save-codec.js";
import { SAVE_ERROR } from "../../game/save/save-errors.js";
import { migrateSave } from "../../game/save/save-migrations.js";
import { validateSave } from "../../game/save/save-validation.js";
import { loadGameData } from "../fixtures/game-data.js";

const data = loadGameData();
const FIXTURE_V1 = readFileSync(new URL("../fixtures/saves/v1-ch01-cp02.json", import.meta.url), "utf8");
const FIXTURE_V2 = readFileSync(new URL("../fixtures/saves/v2-ch01-cp02.json", import.meta.url), "utf8");
const v1 = () => JSON.parse(FIXTURE_V1);
const v2 = () => JSON.parse(FIXTURE_V2);

function assertRejected(save, code) {
  assert.throws(() => validateSave(save, data), (error) => {
    assert.ok(error instanceof RecoverableError);
    assert.equal(error.code, code);
    return true;
  });
}

test("the real version 1 save at CH01-CP02 migrates to exactly the version 2 save of the same run", () => {
  const { save, state, migratedFrom } = readSaveText(FIXTURE_V1, data);
  assert.equal(migratedFrom, 1);
  assert.equal(save.schemaVersion, 2);
  assert.equal(save.createdAt, v1().createdAt, "migration keeps the original creation time");
  assert.deepEqual(state, v2().state);
  // Route progress is carried over unchanged.
  for (const key of ["routeId", "waypointIndex", "bestDistance", "stallSteps", "phase"]) {
    assert.equal(state.autopilot[key], v1().state.autopilot[key], key);
  }
});

test("a version 1 save before the first logic step does not claim the opening event", () => {
  const save = v1();
  save.state.progress.enteredAreaId = null;
  const { save: migrated } = migrateSave(save);
  assert.deepEqual(migrated.state.events, {});
  assert.doesNotThrow(() => validateSave(migrated, data));
});

test("a version 1 'arrived' save becomes running on the last waypoint and stays bound to its checkpoint", () => {
  const save = v1();
  Object.assign(save.state.autopilot, { phase: "arrived", waypointIndex: 3, bestDistance: null });
  Object.assign(save.state.player, { x: 530, y: 280 });
  const { save: migrated } = migrateSave(save);
  assert.equal(migrated.state.autopilot.phase, "running");
  assert.equal(migrated.state.autopilot.stepIndex, 0);
  assert.equal(migrated.state.autopilot.waypointIndex, 3);
  assert.doesNotThrow(() => validateSave(migrated, data));
});

test("a version 1 'stuck' save stays stuck with its reason", () => {
  const save = v1();
  Object.assign(save.state.autopilot, { phase: "stuck", stuckReason: "no_progress" });
  const { save: migrated } = migrateSave(save);
  assert.equal(migrated.state.autopilot.phase, "stuck");
  assert.equal(migrated.state.autopilot.stuckReason, "no_progress");
  assert.doesNotThrow(() => validateSave(migrated, data));
});

test("unknown version 1 fields survive migration and are then rejected, never silently dropped", () => {
  const save = v1();
  save.state.player.extra = true;
  assert.throws(() => readSaveText(JSON.stringify(save), data), (e) => e.code === SAVE_ERROR.INVALID_TYPE);
  const flagged = v1();
  flagged.state.flags = { junk: 1 };
  assert.throws(() => readSaveText(JSON.stringify(flagged), data), (e) => e.code === SAVE_ERROR.STORY_INVALID);
});

test("a migrated save exported and imported again is unchanged", () => {
  const first = readSaveText(FIXTURE_V1, data);
  const second = readSaveText(saveToText(first.save), data);
  assert.equal(second.migratedFrom, null);
  assert.deepEqual(second.save, first.save);
});

test("a legal state after the dialogue passes full validation", () => {
  const save = v2();
  save.state.flags = { ch01_intro_talk_done: true, ch01_investigation_started: true };
  save.state.events["CH01-E002"] = { status: "completed" };
  save.state.progress.quests["CH01-Q001"] = "completed";
  save.state.progress.objectiveId = "CH01-OBJ-VILLAGE-EXIT";
  assert.doesNotThrow(() => validateSave(save, data));
});

test("schema 2 rejects a dialogue in progress, pending autopilot dialogue state and story contradictions", () => {
  const talking = v2();
  talking.state.events["CH01-E002"] = { status: "in_progress", dialogueId: "CH01-DLG-001", lineIndex: 1 };
  assertRejected(talking, SAVE_ERROR.EVENT_IN_PROGRESS);

  const waiting = v2();
  waiting.state.autopilot.waitSteps = 5;
  assertRejected(waiting, SAVE_ERROR.AUTOPILOT_INVALID);

  const flagOnly = v2();
  flagOnly.state.flags = { ch01_intro_talk_done: true };
  assertRejected(flagOnly, SAVE_ERROR.STORY_INCONSISTENT);

  const eventWithoutResults = v2();
  eventWithoutResults.state.events["CH01-E002"] = { status: "completed" };
  assertRejected(eventWithoutResults, SAVE_ERROR.STORY_INCONSISTENT);

  const questDoneAlone = v2();
  questDoneAlone.state.progress.quests["CH01-Q001"] = "completed";
  assertRejected(questDoneAlone, SAVE_ERROR.STORY_INCONSISTENT);

  const wrongObjective = v2();
  wrongObjective.state.progress.objectiveId = "CH01-OBJ-A01-DONE";
  assertRejected(wrongObjective, SAVE_ERROR.STORY_INCONSISTENT);

  const stageWithoutGoal = v2();
  stageWithoutGoal.state.progress.stage = "exit_reached";
  assertRejected(stageWithoutGoal, SAVE_ERROR.STORY_INCONSISTENT);

  const openingClaimed = v2();
  openingClaimed.state.progress.enteredAreaId = null;
  assertRejected(openingClaimed, SAVE_ERROR.STORY_INCONSISTENT);

  const missingQuest = v2();
  missingQuest.state.progress.quests = {};
  assertRejected(missingQuest, SAVE_ERROR.STORY_INCONSISTENT);

  const unknownObjective = v2();
  unknownObjective.state.progress.objectiveId = "CH09-OBJ";
  assertRejected(unknownObjective, SAVE_ERROR.STORY_INVALID);
});

test("schema 2 rejects a plan step that does not match the checkpoint", () => {
  const save = v2();
  Object.assign(save.state.autopilot, { stepIndex: 2, routeId: "CH01-A01-R02", waypointIndex: 0 });
  assertRejected(save, SAVE_ERROR.CHECKPOINT_MISMATCH);
  const otherPlan = v2();
  otherPlan.state.autopilot.planId = "CH09-PLAN";
  assertRejected(otherPlan, SAVE_ERROR.CHECKPOINT_MISMATCH);
});

test("schema 2 rejects a completed plan and a stuck phase without a reason, which would stop the game silently", () => {
  const completed = v2();
  completed.state.autopilot.phase = "completed";
  assertRejected(completed, SAVE_ERROR.AUTOPILOT_INVALID);
  const silentStuck = v2();
  silentStuck.state.autopilot.phase = "stuck";
  assertRejected(silentStuck, SAVE_ERROR.AUTOPILOT_INVALID);
  const reasonWhileRunning = v2();
  reasonWhileRunning.state.autopilot.stuckReason = "no_progress";
  assertRejected(reasonWhileRunning, SAVE_ERROR.AUTOPILOT_INVALID);
});
