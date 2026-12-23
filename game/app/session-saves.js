/**
 * @module app/session-saves
 * Responsibility: the session save: load it from local storage, replace it at checkpoints and by imports, and hand
 *   it out for restoring and exporting (0174, taken out of app/controller without a change).
 * Owns state: the latest valid save object, whether it reached local storage, and how many checkpoint saves did.
 * Public API: createSessionSaves({ data, saveStore, now, logger }) -> { loadLocal(), saveCheckpoint(state, manual),
 *   importText(text), restore(), exportText(), logRestored(source), getSummary(), getAutoSaveCount() }
 * Depends on: core/errors, core/freeze, core/version, rules/state, save/save-codec, save/save-errors, save/save-validation,
 *   app/player-notices
 *
 * Save priority (0030 section 4.4): "restart from save" and "export" always use the session save.
 * It is loaded from local storage at creation, and replaced by each checkpoint save or valid import.
 * When the local write fails, the session save is kept and marked persisted: false (session only).
 */
import { RecoverableError } from "../core/errors.js";
import { deepFreeze } from "../core/freeze.js";
import { GAME_VERSION } from "../core/version.js";
import { createCheckpointAutopilot } from "../rules/state.js";
import { deserializeSave, readSaveText, saveToText, serializeSave, summarizeSave } from "../save/save-codec.js";
import { SAVE_ERROR } from "../save/save-errors.js";
import { validateSave } from "../save/save-validation.js";
import { NOTICE } from "./player-notices.js";

/**
 * @param {{ data: object, saveStore: object|null, now: () => string, logger: object }} options saveStore: app/save-store, or null
 *   without storage; now: the ISO time written into a save.
 * @returns {object} The functions of the public API above; expected storage and save problems are returned, never thrown.
 */
export function createSessionSaves({ data, saveStore, now, logger }) {
  /** @type {{ save: object, persisted: boolean }|null} */
  let currentSave = null;
  // Checkpoint saves that reached local storage, so that the page can tell the player of each.
  let autoSaveCount = 0;

  /**
   * Adopt a valid local save as the session save.
   * @returns {{ notice: string, code: string }|null} What to tell the player about an unusable one.
   */
  function loadLocal() {
    if (!saveStore) return null;
    let text;
    try {
      text = saveStore.read();
    } catch (error) {
      if (!(error instanceof RecoverableError)) throw error;
      logger.warn("save.local.read_failed", { code: error.code });
      return { notice: NOTICE.LOCAL_READ_FAILED, code: error.code };
    }
    if (text === null || text === undefined) return null;
    try {
      const { save, migratedFrom } = readSaveText(text, data);
      if (migratedFrom !== null) logMigrated(migratedFrom, save);
      currentSave = { save, persisted: true };
      logger.info("save.local.loaded", summarizeSave(save));
      return null;
    } catch (error) {
      if (!(error instanceof RecoverableError)) throw error;
      // Left in place, not deleted; the next checkpoint save overwrites it (0030 section 4.4).
      if (error.code === SAVE_ERROR.UNEXPECTED) keepAside(text, error);
      else logger.warn("save.local.invalid", { code: error.code });
      return { notice: NOTICE.LOCAL_INVALID, code: error.code };
    }
  }

  /** Perhaps the save is good and the game is wrong: a copy stays when the save is overwritten. */
  function keepAside(text, error) {
    logger.error("save.local.failed", { code: error.code }, error.cause);
    try {
      saveStore.setAside(text);
      logger.info("save.local.set_aside", { length: text.length });
    } catch (failure) {
      if (!(failure instanceof RecoverableError)) throw failure;
      logger.warn("save.local.set_aside_failed", { code: failure.code });
    }
  }

  function logMigrated(from, save) {
    logger.info("save.migrated", { from, to: save.schemaVersion, checkpointId: save.checkpointId });
  }

  /**
   * Write a save to the local slot.
   * @returns {boolean} True when it reached local storage.
   */
  function persist(save) {
    if (!saveStore) {
      logger.warn("save.write.failed", { code: "save.storage_unavailable", checkpointId: save.checkpointId });
      return false;
    }
    try {
      saveStore.write(saveToText(save));
      logger.info("save.write.succeeded", { checkpointId: save.checkpointId });
      return true;
    } catch (error) {
      if (!(error instanceof RecoverableError)) throw error;
      logger.warn("save.write.failed", { code: error.code, checkpointId: save.checkpointId });
      return false;
    }
  }

  /**
   * Save the state of the step that reached the checkpoint (0030 section 4.3).
   * @param {boolean} manual Whether the player is at the controls.
   * @returns {string|null} The NOTICE to show when the save was not made or did not reach local storage, else null.
   */
  function saveCheckpoint(state, manual) {
    // A save holds its checkpoint's own plan step. The autopilot may pass a checkpoint on another step, for
    // instance on its way back through the village.
    const checkpoint = data.checkpoints[state.progress.checkpointId];
    const onItsStep = state.autopilot.planId === checkpoint.planId && state.autopilot.stepIndex === checkpoint.planStepIndex;
    const saved = manual || !onItsStep ? { ...state, autopilot: createCheckpointAutopilot(checkpoint, data) } : state;
    const save = serializeSave(saved, { createdAt: now(), gameVersion: GAME_VERSION });
    // Never keep a save that could not be loaded again: check it as an import would.
    try {
      validateSave(save, data);
    } catch (error) {
      if (!(error instanceof RecoverableError)) throw error;
      logger.warn("save.skipped", { code: error.code, checkpointId: save.checkpointId });
      return NOTICE.SAVE_SKIPPED;
    }
    logger.info("save.created", summarizeSave(save));
    const persisted = persist(save);
    currentSave = { save, persisted };
    if (persisted) autoSaveCount += 1;
    return persisted ? null : NOTICE.WRITE_FAILED;
  }

  /**
   * Import save text: parse -> migrate -> validate -> new state, then write locally.
   * Any failure before the write leaves the session save and the local save unchanged.
   * @param {string|null} text File text, or null when ui/ could not read the file.
   * @returns {{ ok: true, persisted: boolean, state: object } | { ok: false, code: string }}
   */
  function importText(text) {
    if (typeof text !== "string") {
      // ui/ could not read the chosen file.
      logger.warn("save.import.rejected", { code: "save.file_read_failed" });
      return { ok: false, code: "save.file_read_failed" };
    }
    logger.info("save.import.started", { length: text.length });
    let result;
    try {
      result = readSaveText(text, data);
    } catch (error) {
      if (error instanceof RecoverableError && error.code !== SAVE_ERROR.UNEXPECTED) {
        logger.warn("save.import.rejected", { code: error.code, ...error.context });
        return { ok: false, code: error.code };
      }
      // Unexpected: still a rejection for the player, but logged as an ERROR for developers.
      logger.error("save.import.failed", { code: "save.unexpected" }, error.cause ?? error);
      return { ok: false, code: "save.unexpected" };
    }
    const { save, migratedFrom } = result;
    const state = deepFreeze(result.state);
    if (migratedFrom !== null) logMigrated(migratedFrom, save);
    const persisted = persist(save);
    currentSave = { save, persisted };
    return { ok: true, persisted, state };
  }

  /** @returns {object|null} The whole saved GameState, or null without a session save. */
  function restore() {
    return currentSave ? deepFreeze(deserializeSave(currentSave.save, data)) : null;
  }

  /** @param {string} source Why the session save replaced the running state. */
  function logRestored(source) {
    logger.info("save.restored", { source, ...summarizeSave(currentSave.save) });
  }

  /** @returns {string|null} The session save as JSON, or null without one. */
  function getText() {
    return currentSave ? saveToText(currentSave.save) : null;
  }

  /** @returns {{ text: string, fileName: string } | null} The session save for a file, or null without one. */
  function exportText() {
    if (!currentSave) return null;
    const { save } = currentSave;
    logger.info("save.exported", summarizeSave(save));
    return { text: getText(), fileName: `silent-realm-save-${save.checkpointId}.json` };
  }

  /** @returns {{ checkpointId: string, createdAt: string, schemaVersion: number, persisted: boolean }|null} */
  function getSummary() {
    return currentSave ? Object.freeze({ ...summarizeSave(currentSave.save), persisted: currentSave.persisted }) : null;
  }

  return Object.freeze({ loadLocal, saveCheckpoint, importText, restore, getText, exportText, logRestored, getSummary, getAutoSaveCount: () => autoSaveCount });
}
