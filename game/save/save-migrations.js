/**
 * @module save/save-migrations
 * Responsibility: the current save schema version and the migration entry point (standard 7.4).
 * Owns state: none.
 * Public API: SAVE_SCHEMA_VERSION, migrateSave(saveObject) -> { save, migratedFrom }
 * Depends on: save/save-errors
 *
 * To change the save structure: raise SAVE_SCHEMA_VERSION, add MIGRATIONS[old] = (save) => newSave,
 * and keep a fixture of the old version in tests/fixtures/saves/ with a "migrates and restores" test.
 */
import { SAVE_ERROR, rejectSave } from "./save-errors.js";

export const SAVE_SCHEMA_VERSION = 1;

// MIGRATIONS[n] turns a version n save into a version n + 1 save. Empty while only version 1 exists.
const MIGRATIONS = Object.freeze({});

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
  return { save, migratedFrom: version === SAVE_SCHEMA_VERSION ? null : version };
}
