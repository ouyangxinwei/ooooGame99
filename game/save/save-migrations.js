/**
 * @module save/save-migrations
 * Responsibility: the current save schema version and the migration entry point (standard 7.4).
 * Owns state: none.
 * Public API: SAVE_SCHEMA_VERSION, migrateSave(saveObject) -> { save, migratedFrom }
 *
 * Version history: 1 (0030: position, checkpoint, autopilot route progress, rng);
 *   2 (0031: quests, objective, stage, flags, events, autopilot plan step and dialogue wait);
 *   3 (0132: player.build and player.items);
 *   4 (0152: player.build.weaponLevels, learnedSkills and carriedSkillId; puzzles).
 * Depends on: save/save-errors, save/save-relocations
 *
 * To change the save structure: raise SAVE_SCHEMA_VERSION, add MIGRATIONS[old] = (save) => newSave,
 * and keep a fixture of the old version in tests/fixtures/saves/ with a "migrates and restores" test.
 */
import { SAVE_ERROR, rejectSave } from "./save-errors.js";
import { relocateSave } from "./save-relocations.js";

export const SAVE_SCHEMA_VERSION = 4;

// MIGRATIONS[n] turns a version n save into a version n + 1 save.
const MIGRATIONS = Object.freeze({ 1: migrateV1ToV2, 2: migrateV2ToV3, 3: migrateV3ToV4 });

// Content IDs of the only chapter/plan that schema 1 saves can come from (0029/0030). A migration
// describes a frozen past version, so these stay literal even if data/ changes later.
const V1 = Object.freeze({
  planId: "CH01-A01-PLAN",
  questId: "CH01-Q001",
  objectiveId: "CH01-OBJ-TALK-EVE",
  stage: "village",
  openingEventId: "CH01-E001",
});

/**
 * Schema 1 -> 2 (0031 section 4.5). Version 1 code had no dialogue, events or quests, so every
 * version 1 save is "before talking to Eve": CH01-Q001 active, objective "talk to Eve".
 * - CH01-E001 (opening) is completed only when the first logic step already ran (enteredAreaId set).
 * - Autopilot: plan step 1 (walk R01) with route progress unchanged. "arrived" (end of R01) becomes
 *   "running" on the last waypoint, so the next step moves on to the interact step by itself while the
 *   save still matches its checkpoint's plan step. "stuck" stays stuck with its reason.
 * Unknown fields are carried over unchanged so that validation rejects them; nothing is guessed.
 */
function migrateV1ToV2(save) {
  const state = save.state;
  if (!isObject(state) || !isObject(state.progress) || !isObject(state.autopilot) || !isObject(state.events)) {
    return { ...save, schemaVersion: 2 };
  }
  const { progress, autopilot } = state;
  const opened = progress.enteredAreaId !== null && progress.enteredAreaId !== undefined;
  const arrived = autopilot.phase === "arrived";
  return {
    ...save,
    schemaVersion: 2,
    state: {
      ...state,
      progress: { ...progress, quests: { [V1.questId]: "active" }, objectiveId: V1.objectiveId, stage: V1.stage },
      events: { ...state.events, ...(opened ? { [V1.openingEventId]: { status: "completed" } } : {}) },
      autopilot: {
        planId: V1.planId,
        stepIndex: 0,
        ...autopilot,
        ...(arrived ? { phase: "running", bestDistance: null, stallSteps: 0 } : {}),
        actionSent: false,
        waitSteps: 0,
        seenLineIndex: null,
      },
    },
  };
}

/**
 * Schema 2 -> 3 (0132). Version 2 code had no way to gain or change anything, so every version 2 save has
 * the starting weapon, no equipment, level 1 and no items. Literals: a frozen past version, as above.
 */
function migrateV2ToV3(save) {
  const state = save.state;
  if (!isObject(state) || !isObject(state.player)) return { ...save, schemaVersion: 3 };
  const build = { weaponId: "weapon.basic", equipment: {}, level: 1, exp: 0 };
  // The save's own fields win, so a wrong one is rejected by validation instead of being replaced.
  return { ...save, schemaVersion: 3, state: { ...state, player: { build, items: {}, ...state.player } } };
}

/**
 * Schema 3 -> 4 (0152). Version 3 code had no weapon levels, skills to learn or puzzles with a state of their
 * own, so every version 3 save has none of them. A level its experience is now enough for is given after
 * validation (save-codec), not here.
 */
function migrateV3ToV4(save) {
  const state = save.state;
  if (!isObject(state) || !isObject(state.player) || !isObject(state.player.build)) return { ...save, schemaVersion: 4 };
  const build = { weaponLevels: {}, learnedSkills: [], carriedSkillId: null, ...state.player.build };
  return { ...save, schemaVersion: 4, state: { puzzles: {}, ...state, player: { ...state.player, build } } };
}

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

/**
 * Bring a parsed save up to SAVE_SCHEMA_VERSION. Never mutates the input.
 * @param {object} saveObject Parsed JSON.
 * @returns {{ save: object, migratedFrom: number|null }}
 * @throws {RecoverableError} save.version_invalid / save.version_too_new / save.version_too_old.
 */
export function migrateSave(saveObject) {
  const version = saveObject?.schemaVersion;
  if (!Number.isInteger(version) || version < 1) {
    rejectSave(SAVE_ERROR.VERSION_INVALID, "Invalid schemaVersion", { schemaVersion: version });
  }
  if (version > SAVE_SCHEMA_VERSION) {
    rejectSave(SAVE_ERROR.VERSION_TOO_NEW, `Save version ${version} is newer than ${SAVE_SCHEMA_VERSION}`, {
      schemaVersion: version,
    });
  }
  let save = saveObject;
  for (let from = version; from < SAVE_SCHEMA_VERSION; from += 1) {
    const migrate = MIGRATIONS[from];
    if (!migrate) {
      rejectSave(SAVE_ERROR.VERSION_TOO_OLD, `No migration from save version ${from}`, { schemaVersion: version });
    }
    save = migrate(save);
  }
  return { save: relocateSave(save), migratedFrom: version === SAVE_SCHEMA_VERSION ? null : version };
}
