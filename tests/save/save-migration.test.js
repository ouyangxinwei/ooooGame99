import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { RecoverableError } from "../../game/core/errors.js";
import { readSaveText, saveToText } from "../../game/save/save-codec.js";
import { SAVE_ERROR } from "../../game/save/save-errors.js";
import { SAVE_SCHEMA_VERSION, migrateSave } from "../../game/save/save-migrations.js";
import { validateSave } from "../../game/save/save-validation.js";
import { currentSave, loadGameData } from "../fixtures/game-data.js";

const data = loadGameData();
const FIXTURE_V1 = readFileSync(new URL("../fixtures/saves/v1-ch01-cp02.json", import.meta.url), "utf8");
const FIXTURE_V2 = readFileSync(new URL("../fixtures/saves/v2-ch01-cp02.json", import.meta.url), "utf8");
const v1 = () => JSON.parse(FIXTURE_V1);
const v2 = () => currentSave(FIXTURE_V2);

function assertRejected(save, code, what) {
  assert.throws(() => validateSave(save, data), (error) => {
    assert.ok(error instanceof RecoverableError);
    assert.equal(error.code, code);
    if (what !== undefined) assert.equal(error.context.what, what);
    return true;
  });
}

test("the real version 1 save at CH01-CP02 migrates to exactly the state of the version 2 save of the same run", () => {
  const { save, state, migratedFrom } = readSaveText(FIXTURE_V1, data);
  assert.equal(migratedFrom, 1);
  assert.equal(save.schemaVersion, SAVE_SCHEMA_VERSION);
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
  // Since 0123 the village route is shorter: such a save goes on from the plaza checkpoint.
  assert.equal(migrated.state.autopilot.waypointIndex, 1);
  assert.deepEqual([migrated.state.player.x, migrated.state.player.y], [386, 350]);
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
  wrongObjective.state.progress.objectiveId = "CH01-OBJ-CHAPTER-DONE";
  assertRejected(wrongObjective, SAVE_ERROR.STORY_INCONSISTENT);

  const stageWithoutGoal = v2();
  stageWithoutGoal.state.progress.stage = "creek_trail";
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

const OLD_CP09 = readFileSync(new URL("../fixtures/saves/v2-ch01-cp09-before-0123.json", import.meta.url), "utf8");

test("a CP09 save from before the village moved (0123) stands on the new road and keeps its story", () => {
  const old = JSON.parse(OLD_CP09);
  assertRejected({ ...currentSave(OLD_CP09), state: { ...currentSave(OLD_CP09).state, player: { ...currentSave(OLD_CP09).state.player, ...old.state.player } } }, SAVE_ERROR.POSITION_BLOCKED);
  const { save, state, migratedFrom } = readSaveText(OLD_CP09, data);
  assert.equal(migratedFrom, 2);
  const { position } = data.checkpoints["CH01-CP09"];
  assert.deepEqual([state.player.x, state.player.y], [position.x, position.y]);
  for (const part of ["progress", "rng"]) assert.deepEqual(state[part], old.state[part], part);
  for (const part of ["flags", "events"]) assert.deepEqual({ ...state[part], ...old.state[part] }, state[part], `${part}: nothing lost`);
  assert.deepEqual(readSaveText(saveToText(save), data).save, save, "loading it again changes nothing");
});

test("only old village saves are moved: a current blocked CP09 save is still rejected", () => {
  const current = { ...JSON.parse(OLD_CP09), gameVersion: "0.1.13" };
  assert.throws(() => readSaveText(JSON.stringify(current), data), (e) => e.code === SAVE_ERROR.POSITION_BLOCKED);
});

test("saves from before the guardian (0167) still load: a diverted one counts as past it, one before it is unchanged", () => {
  const read = (id) => readFileSync(new URL(`../fixtures/saves/v3-ch01-${id}-before-0167.json`, import.meta.url), "utf8");
  const NEW_EVENTS = ["CH01-E018", "CH01-E020"];
  const NEW_FLAGS = ["ch01_a04_guardian_stopped", "ch01_a04_branch_board_raised"];
  for (const id of ["cp07", "cp11"]) {
    const old = JSON.parse(read(id));
    assert.equal(old.gameVersion, "0.1.34");
    const { save, state, migratedFrom } = readSaveText(read(id), data);
    assert.equal(migratedFrom, 3);
    for (const eventId of NEW_EVENTS) assert.deepEqual(state.events[eventId], { status: "completed" }, id);
    for (const flagId of NEW_FLAGS) assert.equal(state.flags[flagId], true, id);
    assert.deepEqual([state.player.items, state.player.build.exp], [old.state.player.items, old.state.player.build.exp], "no reward for a fight that did not happen");
    assert.deepEqual(readSaveText(saveToText(save), data).save, save, "loading it again changes nothing");
    // The same save claiming to be from now is not repaired.
    assert.throws(() => readSaveText(JSON.stringify({ ...old, gameVersion: "0.1.35" }), data), (e) => e.code === SAVE_ERROR.STORY_INCONSISTENT);
  }
  const before = JSON.parse(read("cp06"));
  const { build, ...player } = before.state.player;
  assert.deepEqual(readSaveText(read("cp06"), data).state, { ...before.state, player: { ...player, build: { ...build, weaponLevels: {}, learnedSkills: [], carriedSkillId: null } }, puzzles: {} });
});

const FIXTURE_CP03 = readFileSync(new URL("../fixtures/saves/v2-ch01-cp03.json", import.meta.url), "utf8");
const cp03 = () => currentSave(FIXTURE_CP03);

test("the CH01-CP03 save (A02, schema 2) migrates and round-trips", () => {
  const { save, migratedFrom } = readSaveText(FIXTURE_CP03, data);
  assert.equal(migratedFrom, 2);
  assert.equal(save.state.progress.areaId, "CH01-A02");
  assert.deepEqual(readSaveText(saveToText(save), data).save, save);
});

test("schema 2 rejects A02 story contradictions (0032)", () => {
  const questWithoutSource = v2();
  questWithoutSource.state.progress.quests["CH01-Q002"] = "active";
  assertRejected(questWithoutSource, SAVE_ERROR.STORY_INCONSISTENT, "quest_source");

  const creekWithoutQuest = cp03();
  delete creekWithoutQuest.state.progress.quests["CH01-Q002"];
  assertRejected(creekWithoutQuest, SAVE_ERROR.STORY_INCONSISTENT, "quest_source");

  const creekQuestDone = cp03();
  creekQuestDone.state.progress.quests["CH01-Q002"] = "completed";
  assertRejected(creekQuestDone, SAVE_ERROR.STORY_INCONSISTENT, "quest_without_event");

  const flagWithoutObservation = cp03();
  flagWithoutObservation.state.flags.ch01_creek_trace_observed = true;
  assertRejected(flagWithoutObservation, SAVE_ERROR.STORY_INCONSISTENT, "flag_without_event");

  const observationWithoutFlag = cp03();
  observationWithoutFlag.state.events["CH01-E011"] = { status: "completed" };
  assertRejected(observationWithoutFlag, SAVE_ERROR.STORY_INCONSISTENT, "event_flags");

  const observedBeforeA02 = v2();
  observedBeforeA02.state.events["CH01-E011"] = { status: "completed" };
  observedBeforeA02.state.flags.ch01_creek_trace_observed = true;
  assertRejected(observedBeforeA02, SAVE_ERROR.STORY_INCONSISTENT, "event_area_not_visited");

  const stageInWrongArea = cp03();
  stageInWrongArea.state.progress.stage = "village";
  assertRejected(stageInWrongArea, SAVE_ERROR.STORY_INCONSISTENT, "stage_area");

  const notEntered = cp03();
  notEntered.state.progress.enteredAreaId = null;
  assertRejected(notEntered, SAVE_ERROR.STORY_INCONSISTENT, "entered_area");

  const objectiveAhead = cp03();
  objectiveAhead.state.progress.objectiveId = "CH01-OBJ-OPEN-GATE";
  assertRejected(objectiveAhead, SAVE_ERROR.STORY_INCONSISTENT, "objective");

  const observing = cp03();
  observing.state.events["CH01-E011"] = { status: "in_progress", dialogueId: "CH01-CLUE-001", lineIndex: 0 };
  assertRejected(observing, SAVE_ERROR.EVENT_IN_PROGRESS);
});

test("schema 2 rejects an area that does not match the checkpoint", () => {
  const save = cp03();
  save.state.progress.areaId = "CH01-A01";
  save.state.progress.enteredAreaId = "CH01-A01";
  assertRejected(save, SAVE_ERROR.CHECKPOINT_MISMATCH);
  const wrongCheckpoint = cp03();
  wrongCheckpoint.checkpointId = "CH01-CP02";
  wrongCheckpoint.state.progress.checkpointId = "CH01-CP02";
  assertRejected(wrongCheckpoint, SAVE_ERROR.CHECKPOINT_MISMATCH);
});

test("schema 2 accepts the A02 states a run can reach at CH01-CP03: not observed, or observed", () => {
  assert.doesNotThrow(() => validateSave(cp03(), data));
  const observed = cp03();
  observed.state.events["CH01-E011"] = { status: "completed" };
  observed.state.flags.ch01_creek_trace_observed = true;
  assert.doesNotThrow(() => validateSave(observed, data));
});

test("the 0032 stage creek_exit_reached is no longer used: such a hand-made save is rejected as an unknown stage (0035)", () => {
  // 0032 accepted this state; since 0035 the A02 exit moves into A03, and a run never saves there.
  const save = cp03();
  save.state.progress.stage = "creek_exit_reached";
  save.state.progress.objectiveId = "CH01-OBJ-FOLLOW-CREEK";
  assert.throws(() => validateSave(save, data), (error) => {
    assert.equal(error.code, SAVE_ERROR.STORY_INVALID);
    assert.equal(error.context.field, "progress.stage");
    return true;
  });
});
