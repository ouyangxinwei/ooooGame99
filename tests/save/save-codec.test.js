import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { RecoverableError } from "../../game/core/errors.js";
import { createInitialState } from "../../game/rules/state.js";
import {
  deserializeSave,
  parseSaveText,
  readSaveText,
  saveToText,
  serializeSave,
} from "../../game/save/save-codec.js";
import { SAVE_ERROR } from "../../game/save/save-errors.js";
import { SAVE_SCHEMA_VERSION, migrateSave } from "../../game/save/save-migrations.js";
import { validateSave } from "../../game/save/save-validation.js";
import { loadGameData } from "../fixtures/game-data.js";

const data = loadGameData();
const FIXTURE_V1 = readFileSync(new URL("../fixtures/saves/v1-ch01-cp02.json", import.meta.url), "utf8");
const FIXTURE_V2 = readFileSync(new URL("../fixtures/saves/v2-ch01-cp02.json", import.meta.url), "utf8");
const META = { createdAt: "2026-12-20T00:00:00.000Z", gameVersion: "test" };

/** The current-version (schema 2) save at CH01-CP02. */
function fixtureSave() {
  return JSON.parse(FIXTURE_V2);
}

function assertRejected(fn, code) {
  assert.throws(fn, (error) => {
    assert.ok(error instanceof RecoverableError, `expected RecoverableError, got ${error?.name}`);
    assert.equal(error.code, code);
    return true;
  });
}

test("serialize -> text -> parse -> deserialize returns an identical state, autopilot and rng included", () => {
  const state = fixtureSave().state;
  const save = serializeSave(state, META);
  assert.equal(save.schemaVersion, SAVE_SCHEMA_VERSION);
  assert.equal(save.checkpointId, state.progress.checkpointId);
  const restored = deserializeSave(parseSaveText(saveToText(save)), data);
  assert.deepEqual(restored, state);
  assert.notEqual(restored, state, "restored state must be an independent copy");
});

test("serialize keeps an independent copy of the state", () => {
  const state = structuredClone(fixtureSave().state);
  const save = serializeSave(state, META);
  state.player.x = 999;
  assert.notEqual(save.state.player.x, 999);
});

test("the version 2 fixture validates and restores (baseline for future migrations)", () => {
  const { save, state, migratedFrom } = readSaveText(FIXTURE_V2, data);
  assert.equal(save.schemaVersion, 2);
  assert.equal(migratedFrom, null);
  assert.equal(state.progress.checkpointId, "CH01-CP02");
  assert.equal(state.autopilot.waypointIndex, 1);
});

test("a save of the opening state is valid too", () => {
  const opening = createInitialState({ data, checkpointId: "CH01-CP01", seed: 7 });
  const save = serializeSave(opening, META);
  assert.deepEqual(deserializeSave(save, data), opening);
});

const REJECTIONS = [
  ["text that is not JSON", () => readSaveText("{not json", data), SAVE_ERROR.NOT_JSON],
  ["JSON that is not an object", () => readSaveText("[1,2]", data), SAVE_ERROR.NOT_JSON],
  ["missing schemaVersion", (s) => delete s.schemaVersion, SAVE_ERROR.VERSION_INVALID],
  ["non-integer schemaVersion", (s) => (s.schemaVersion = "1"), SAVE_ERROR.VERSION_INVALID],
  ["newer schemaVersion", (s) => (s.schemaVersion = 99), SAVE_ERROR.VERSION_TOO_NEW],
  ["missing createdAt", (s) => delete s.createdAt, SAVE_ERROR.MISSING_FIELD],
  ["missing state partition", (s) => delete s.state.rng, SAVE_ERROR.MISSING_FIELD],
  ["missing player field", (s) => delete s.state.player.x, SAVE_ERROR.MISSING_FIELD],
  ["wrong type of position", (s) => (s.state.player.x = "381"), SAVE_ERROR.INVALID_TYPE],
  ["unknown facing", (s) => (s.state.player.facing = "up"), SAVE_ERROR.INVALID_TYPE],
  ["extra state partition", (s) => (s.state.cheats = {}), SAVE_ERROR.INVALID_TYPE],
  ["unknown checkpoint", (s) => {
    s.checkpointId = "CH09-CP99";
    s.state.progress.checkpointId = "CH09-CP99";
  }, SAVE_ERROR.CHECKPOINT_UNKNOWN],
  ["checkpoint differs from the state", (s) => (s.checkpointId = "CH01-CP01"), SAVE_ERROR.CHECKPOINT_MISMATCH],
  ["unknown area", (s) => (s.state.progress.areaId = "CH09-A09"), SAVE_ERROR.CHECKPOINT_MISMATCH],
  ["blocked position", (s) => {
    s.state.player.x = 490; // inside the ancient tree
    s.state.player.y = 265;
  }, SAVE_ERROR.POSITION_BLOCKED],
  ["a route other than the checkpoint's plan step", (s) => (s.state.autopilot.routeId = "CH01-A01-R99"), SAVE_ERROR.CHECKPOINT_MISMATCH],
  ["waypoint index out of range", (s) => (s.state.autopilot.waypointIndex = 9), SAVE_ERROR.ROUTE_INVALID],
  ["unknown autopilot phase", (s) => (s.state.autopilot.phase = "flying"), SAVE_ERROR.AUTOPILOT_INVALID],
  ["negative stall counter", (s) => (s.state.autopilot.stallSteps = -1), SAVE_ERROR.AUTOPILOT_INVALID],
  ["invalid rng state", (s) => (s.state.rng.state = 1.5), SAVE_ERROR.RNG_INVALID],
  ["an extra top-level field", (s) => (s.junk = 1), SAVE_ERROR.INVALID_TYPE],
  ["an extra player field", (s) => (s.state.player.extra = true), SAVE_ERROR.INVALID_TYPE],
  ["an extra autopilot field", (s) => (s.state.autopilot.speed = 9), SAVE_ERROR.INVALID_TYPE],
  ["an unknown flag", (s) => (s.state.flags = { a: true }), SAVE_ERROR.STORY_INVALID],
  ["a flag that is not true", (s) => (s.state.flags = { ch01_intro_talk_done: 1 }), SAVE_ERROR.STORY_INVALID],
  ["content in world before any schema defines it", (s) => (s.state.world = { foo: [1, 2, 3] }), SAVE_ERROR.INVALID_TYPE],
  ["a prototype key in events", (s) => (s.state.events = JSON.parse('{"__proto__":{"x":1}}')), SAVE_ERROR.STORY_INVALID],
  ["a chapter that differs from the checkpoint", (s) => (s.state.progress.chapterId = "CH99"), SAVE_ERROR.CHECKPOINT_MISMATCH],
  ["an entered area that differs from the area", (s) => (s.state.progress.enteredAreaId = "CH01-A02"), SAVE_ERROR.CHECKPOINT_MISMATCH],
  ["a prototype name as checkpoint", (s) => {
    s.checkpointId = "__proto__";
    s.state.progress.checkpointId = "__proto__";
  }, SAVE_ERROR.CHECKPOINT_UNKNOWN],
];

for (const [name, change, code] of REJECTIONS) {
  test(`rejects a save with ${name} (${code})`, () => {
    if (change.length === 0) {
      assertRejected(change, code);
      return;
    }
    const save = fixtureSave();
    change(save);
    assertRejected(() => readSaveText(JSON.stringify(save), data), code);
  });
}

test("rejects a checkpoint that is not saveable", () => {
  const changed = structuredClone(data);
  changed.checkpoints["CH01-CP02"].saveable = false;
  assertRejected(() => validateSave(fixtureSave(), changed), SAVE_ERROR.CHECKPOINT_NOT_SAVEABLE);
});

test("rejects a save whose area does not exist in the current data", () => {
  const changed = structuredClone(data);
  delete changed.areas["CH01-A01"];
  assertRejected(() => validateSave(fixtureSave(), changed), SAVE_ERROR.AREA_UNKNOWN);
});

test("migrateSave passes the current version through and rejects versions below 1", () => {
  const save = fixtureSave();
  assert.deepEqual(migrateSave(save), { save, migratedFrom: null });
  // Version 0 is below the first version and therefore invalid, not "too old".
  assertRejected(() => migrateSave({ ...save, schemaVersion: 0 }), SAVE_ERROR.VERSION_INVALID);
});

test("route of another checkpoint is rejected as a mismatch", () => {
  const changed = structuredClone(data);
  changed.autopilotRoutes["CH01-A01-R02"] = { ...changed.autopilotRoutes["CH01-A01-R01"], id: "CH01-A01-R02" };
  const save = fixtureSave();
  save.state.autopilot.routeId = "CH01-A01-R02";
  assertRejected(() => validateSave(save, changed), SAVE_ERROR.CHECKPOINT_MISMATCH);
});

test("rejection context stays small even for huge or odd values from the file", () => {
  const save = fixtureSave();
  save.state.autopilot.routeId = "R".repeat(5000);
  assert.throws(() => readSaveText(JSON.stringify(save), data), (error) => {
    assert.equal(error.code, SAVE_ERROR.CHECKPOINT_MISMATCH);
    assert.ok(JSON.stringify(error.context).length < 120);
    return true;
  });
  assert.throws(() => readSaveText(JSON.stringify({ ...fixtureSave(), schemaVersion: Array(5000).fill(1) }), data), (error) => {
    assert.equal(error.context.schemaVersion, "<object>");
    return true;
  });
});
