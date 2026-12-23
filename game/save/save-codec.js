/**
 * @module save/save-codec
 * Responsibility: the only place that builds or reads the save structure (standard 7.2).
 * Owns state: none.
 * Public API: serializeSave(state, { createdAt, gameVersion }), saveToText(saveObject),
 *   parseSaveText(text), deserializeSave(saveObject, data), readSaveText(text, data), summarizeSave(saveObject)
 * Depends on: core/errors, rules/puzzles, rules/rewards, save/save-errors, save/save-migrations, save/save-validation
 *
 * Save object (schemaVersion 4): { schemaVersion, createdAt, gameVersion, checkpointId, state }, where
 * state is the complete GameState (all eight partitions, including autopilot and rng).
 */
import { RecoverableError } from "../core/errors.js";
import { withPuzzleFlags } from "../rules/puzzles.js";
import { raiseLevel } from "../rules/rewards.js";
import { SAVE_ERROR, rejectSave } from "./save-errors.js";
import { SAVE_SCHEMA_VERSION, migrateSave } from "./save-migrations.js";
import { validateSave } from "./save-validation.js";

/**
 * @param {object} state Current GameState (may be frozen; the save holds an independent copy).
 * @param {{ createdAt: string, gameVersion: string }} meta createdAt is an ISO time from app/.
 * @returns {object} Save object.
 * @throws {TypeError} When createdAt or gameVersion is missing (programming error).
 */
export function serializeSave(state, { createdAt, gameVersion }) {
  if (typeof createdAt !== "string" || typeof gameVersion !== "string") {
    throw new TypeError("serializeSave needs createdAt and gameVersion strings");
  }
  // What the player perceives at this moment (0168) is only shown, never saved.
  const { perception: _shown, ...world } = state.world;
  return {
    schemaVersion: SAVE_SCHEMA_VERSION,
    createdAt,
    gameVersion,
    checkpointId: state.progress.checkpointId,
    state: structuredClone({ ...state, world }),
  };
}

/** @returns {string} Readable JSON text for localStorage and export files. */
export function saveToText(saveObject) {
  return JSON.stringify(saveObject, null, 2);
}

/**
 * @param {string} text
 * @returns {object} Parsed save object (not yet migrated or validated).
 * @throws {RecoverableError} save.not_json when the text is not a JSON object.
 */
export function parseSaveText(text) {
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch (error) {
    rejectSave(SAVE_ERROR.NOT_JSON, `Save is not valid JSON: ${error.message}`);
  }
  if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) {
    rejectSave(SAVE_ERROR.NOT_JSON, "Save JSON is not an object");
  }
  return parsed;
}

/**
 * Migrate, fully validate, then return an independent copy of the saved GameState.
 * Nothing is re-initialized: position, route progress, autopilot phase and rng come from the save.
 * @param {object} saveObject Parsed save of any supported version.
 * @param {object} data Frozen game data.
 * @returns {object} GameState.
 * @throws {RecoverableError} With a SAVE_ERROR code.
 */
export function deserializeSave(saveObject, data) {
  return readSave(saveObject, data).state;
}

/**
 * The full import pipeline up to (not including) any storage or state replacement:
 * parse -> migrate -> validate -> GameState.
 * @param {string} text
 * @param {object} data
 * @returns {{ save: object, state: object, migratedFrom: number|null }} save is the migrated save object.
 * @throws {RecoverableError} With a SAVE_ERROR code.
 */
export function readSaveText(text, data) {
  return readSave(parseSaveText(text), data);
}

/** A save comes from outside: whatever goes wrong while it is checked refuses the save, never the game (standard 9.2). */
function readSave(saveObject, data) {
  try {
    return checkSave(saveObject, data);
  } catch (error) {
    if (error instanceof RecoverableError) throw error;
    // The cause is a mistake of the game itself, so whoever logs this needs it.
    throw Object.assign(new RecoverableError(`Checking the save failed: ${error?.message ?? error}`, { code: SAVE_ERROR.UNEXPECTED }), { cause: error });
  }
}

function checkSave(saveObject, data) {
  const { save: migrated, migratedFrom } = migrateSave(saveObject);
  validateSave(migrated, data);
  // Levels added to the game later (0152): what the player has gained already counts for them.
  const player = raiseLevel(migrated.state.player, data);
  // What the water does follows from the parts, never from what the save says about it (0149).
  const save = { ...migrated, state: { ...migrated.state, player, flags: withPuzzleFlags(migrated.state.flags, migrated.state.puzzles, data, migrated.state.progress.chapterId) } };
  return { save, state: structuredClone(save.state), migratedFrom };
}

/** @returns {{ checkpointId: string, createdAt: string, schemaVersion: number }} For display only. */
export function summarizeSave(saveObject) {
  return {
    checkpointId: saveObject.checkpointId,
    createdAt: saveObject.createdAt,
    schemaVersion: saveObject.schemaVersion,
  };
}
