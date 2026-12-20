/**
 * @module app/controller
 * Responsibility: own the current GameState and run status; run fixed logic steps; execute the
 *   start / pause / resume / restart / save commands (standard 4.3, 4.4, 5.4, 7).
 * Owns state: current GameState (deep-frozen), run status, version check result, step scheduler,
 *   the session save (latest valid save object and whether it reached local storage), last notice.
 * Public API: createController({ data, checkpointId, seed, logger, saveStore?, now? }) ->
 *   { start, pause, resume, restart, restoreFromSave, importSave(text), exportSave(),
 *     advance(elapsedMs), getSnapshot(), setVersionStatus(result) }
 * Depends on: core/errors, core/freeze, core/run-status, core/version, rules/constants, rules/state,
 *   rules/step, input/autopilot, save/save-codec, app/step-scheduler
 *
 * Uses no browser API, so the whole run loop can be exercised from Node tests.
 *
 * Save priority (0030 section 4.4): "restart from save" and "export" always use the session save.
 * It is loaded from local storage at creation, and replaced by each checkpoint save or valid import.
 * When the local write fails, the session save is kept and marked persisted: false (session only).
 */
import { RecoverableError } from "../core/errors.js";
import { deepFreeze } from "../core/freeze.js";
import { RUN_STATUS } from "../core/run-status.js";
import { GAME_VERSION } from "../core/version.js";
import { planAutopilot } from "../input/autopilot.js";
import { RULE_EVENT, STEP_MS } from "../rules/constants.js";
import { createInitialState } from "../rules/state.js";
import { stepGame } from "../rules/step.js";
import {
  deserializeSave,
  readSaveText,
  saveToText,
  serializeSave,
  summarizeSave,
} from "../save/save-codec.js";
import { validateSave } from "../save/save-validation.js";
import { createStepScheduler } from "./step-scheduler.js";

const MAX_STEPS_PER_FRAME = 5;

/** Kinds of player-visible notices; ui/ maps them to text. */
export const NOTICE = Object.freeze({
  LOCAL_INVALID: "local_invalid",
  LOCAL_READ_FAILED: "local_read_failed",
  WRITE_FAILED: "write_failed",
  IMPORT_OK: "import_ok",
  IMPORT_OK_SESSION_ONLY: "import_ok_session_only",
  IMPORT_REJECTED: "import_rejected",
});

/**
 * @param {{ data: object, checkpointId: string, seed: number, logger: object,
 *   saveStore?: { read(): string|null, write(text: string): void }|null, now?: () => string }} options
 *   saveStore defaults to none (every save is session only); now returns an ISO time for createdAt.
 * @throws {FatalError} When the initial state cannot be built from data.
 */
export function createController({
  data,
  checkpointId,
  seed,
  logger,
  saveStore = null,
  now = () => new Date().toISOString(),
}) {
  const scheduler = createStepScheduler({ stepMs: STEP_MS, maxStepsPerFrame: MAX_STEPS_PER_FRAME });
  let state = openingState();
  let runStatus = RUN_STATUS.NOT_STARTED;
  let versionStatus = Object.freeze({ status: "unknown", serverVersion: null });
  let failure = null;
  let dropping = false;
  /** @type {{ save: object, persisted: boolean }|null} */
  let currentSave = null;
  let notice = null;
  let noticeId = 0;
  loadLocalSave();

  function openingState() {
    return deepFreeze(createInitialState({ data, checkpointId, seed }));
  }

  function currentPlace() {
    return { areaId: state.progress.areaId, x: round(state.player.x), y: round(state.player.y) };
  }

  /** Start a new run from the opening checkpoint. Only valid before the first start. */
  function start() {
    if (runStatus !== RUN_STATUS.NOT_STARTED) return false;
    state = openingState();
    scheduler.reset();
    runStatus = RUN_STATUS.RUNNING;
    logger.info("game.started", { checkpointId, areaId: state.progress.areaId });
    return true;
  }

  /** Stop logic steps; rendering continues. Game state is untouched. */
  function pause() {
    if (runStatus !== RUN_STATUS.RUNNING) return false;
    runStatus = RUN_STATUS.PAUSED;
    logger.info("game.paused", currentPlace());
    return true;
  }

  /** Continue from the paused state without replaying the time spent paused. */
  function resume() {
    if (runStatus !== RUN_STATUS.PAUSED) return false;
    scheduler.reset();
    runStatus = RUN_STATUS.RUNNING;
    logger.info("game.resumed", currentPlace());
    return true;
  }

  /**
   * Rebuild the complete opening state with createInitialState and run again ("restart from opening").
   * The session save and the local save are not touched; restoreFromSave restarts from the save.
   */
  function restart() {
    if (runStatus !== RUN_STATUS.RUNNING && runStatus !== RUN_STATUS.PAUSED) return false;
    state = openingState();
    scheduler.reset();
    runStatus = RUN_STATUS.RUNNING;
    logger.info("game.restarted", { checkpointId, mode: "from_opening" });
    return true;
  }

  function setNotice(kind, code = null) {
    noticeId += 1;
    notice = Object.freeze({ id: noticeId, kind, code });
  }

  /** At creation: adopt a valid local save as the session save; report an unusable one. */
  function loadLocalSave() {
    if (!saveStore) return;
    let text;
    try {
      text = saveStore.read();
    } catch (error) {
      if (!(error instanceof RecoverableError)) throw error;
      logger.warn("save.local.read_failed", { code: error.code });
      setNotice(NOTICE.LOCAL_READ_FAILED, error.code);
      return;
    }
    if (text === null || text === undefined) return;
    try {
      const { save, migratedFrom } = readSaveText(text, data);
      if (migratedFrom !== null) logMigrated(migratedFrom, save);
      currentSave = { save, persisted: true };
      logger.info("save.local.loaded", summarizeSave(save));
    } catch (error) {
      if (!(error instanceof RecoverableError)) throw error;
      // Left in place, not deleted; the next checkpoint save overwrites it (0030 section 4.4).
      logger.warn("save.local.invalid", { code: error.code });
      setNotice(NOTICE.LOCAL_INVALID, error.code);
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

  /** Called inside stepOnce, right after the step that reached the checkpoint (0030 section 4.3). */
  function saveAtCheckpoint() {
    const save = serializeSave(state, { createdAt: now(), gameVersion: GAME_VERSION });
    // Never keep a save that could not be loaded again: check it as an import would.
    try {
      validateSave(save, data);
    } catch (error) {
      if (!(error instanceof RecoverableError)) throw error;
      logger.warn("save.skipped", { code: error.code, checkpointId: save.checkpointId });
      return;
    }
    logger.info("save.created", summarizeSave(save));
    const persisted = persist(save);
    currentSave = { save, persisted };
    if (!persisted) setNotice(NOTICE.WRITE_FAILED);
  }

  function replaceRunningState(nextState) {
    state = nextState;
    failure = null;
    scheduler.reset();
    runStatus = RUN_STATUS.RUNNING;
  }

  /**
   * Restart from the session save: the whole saved GameState replaces the current one.
   * @returns {boolean} False when there is no session save or the run has failed.
   */
  function restoreFromSave() {
    if (!currentSave || runStatus === RUN_STATUS.FAILED) return false;
    const restored = deepFreeze(deserializeSave(currentSave.save, data));
    replaceRunningState(restored);
    logger.info("save.restored", { source: "session", ...summarizeSave(currentSave.save) });
    return true;
  }

  /**
   * Import save text: parse -> migrate -> validate -> new state, then write locally, then replace.
   * Any failure before the write leaves state, session save and local save unchanged.
   * @param {string|null} text File text, or null when ui/ could not read the file.
   * @returns {{ ok: true, persisted: boolean } | { ok: false, code: string }}
   */
  function importSave(text) {
    if (runStatus === RUN_STATUS.FAILED) return { ok: false, code: "run.failed" };
    if (typeof text !== "string") {
      // ui/ could not read the chosen file.
      logger.warn("save.import.rejected", { code: "save.file_read_failed" });
      setNotice(NOTICE.IMPORT_REJECTED, "save.file_read_failed");
      return { ok: false, code: "save.file_read_failed" };
    }
    logger.info("save.import.started", { length: text.length });
    let result;
    try {
      result = readSaveText(text, data);
    } catch (error) {
      if (error instanceof RecoverableError) {
        logger.warn("save.import.rejected", { code: error.code, ...error.context });
        setNotice(NOTICE.IMPORT_REJECTED, error.code);
        return { ok: false, code: error.code };
      }
      // Unexpected: still a rejection for the player, but logged as an ERROR for developers.
      logger.error("save.import.failed", { code: "save.unexpected" }, error);
      setNotice(NOTICE.IMPORT_REJECTED, "save.unexpected");
      return { ok: false, code: "save.unexpected" };
    }
    const { save, migratedFrom } = result;
    const nextState = deepFreeze(result.state);
    if (migratedFrom !== null) logMigrated(migratedFrom, save);
    const persisted = persist(save);
    currentSave = { save, persisted };
    replaceRunningState(nextState);
    setNotice(persisted ? NOTICE.IMPORT_OK : NOTICE.IMPORT_OK_SESSION_ONLY);
    logger.info("save.restored", { source: "import", ...summarizeSave(save) });
    return { ok: true, persisted };
  }

  /** @returns {{ text: string, fileName: string } | null} The session save as JSON, or null without one. */
  function exportSave() {
    if (!currentSave) return null;
    const { save } = currentSave;
    logger.info("save.exported", summarizeSave(save));
    return { text: saveToText(save), fileName: `silent-realm-save-${save.checkpointId}.json` };
  }

  /**
   * Run the logic steps due for this frame. Does nothing unless running.
   * @param {number} elapsedMs Real time since the previous frame.
   * @returns {number} Logic steps executed.
   */
  function advance(elapsedMs) {
    if (runStatus !== RUN_STATUS.RUNNING) return 0;
    const { steps, dropped } = scheduler.advance(elapsedMs);
    if (dropped && !dropping) {
      logger.warn("loop.steps.dropped.started", { maxStepsPerFrame: MAX_STEPS_PER_FRAME });
    } else if (!dropped && dropping) {
      logger.warn("loop.steps.dropped.ended", {});
    }
    dropping = dropped;
    for (let i = 0; i < steps; i += 1) {
      if (!stepOnce()) return i;
    }
    return steps;
  }

  function stepOnce() {
    try {
      const plan = planAutopilot(state, data);
      const result = stepGame(state, plan, data);
      state = deepFreeze(result.state);
      let saveDue = false;
      for (const event of result.events) {
        logEvent(event);
        if (event.type === RULE_EVENT.CHECKPOINT_REACHED && event.context.saveable) saveDue = true;
      }
      // Save the state of exactly this step, before the next step of the same frame runs.
      if (saveDue) saveAtCheckpoint();
      return true;
    } catch (error) {
      // Unrecoverable: stop the loop so an inconsistent state never keeps running (standard 9.1).
      runStatus = RUN_STATUS.FAILED;
      failure = Object.freeze({ message: String(error?.message ?? error) });
      logger.error("loop.step.failed", currentPlace(), error);
      return false;
    }
  }

  function logEvent(event) {
    if (event.level === "WARN") logger.warn(event.type, event.context);
    else if (event.level === "DEBUG") logger.debug(event.type, event.context);
    else logger.info(event.type, event.context);
  }

  /**
   * @returns {{ state: object, runStatus: string, versionStatus: object, failure: object|null,
   *   save: { checkpointId: string, createdAt: string, schemaVersion: number, persisted: boolean }|null,
   *   notice: { id: number, kind: string, code: string|null }|null }}
   *   Frozen; state is the deep-frozen current GameState.
   */
  function getSnapshot() {
    const save = currentSave
      ? Object.freeze({ ...summarizeSave(currentSave.save), persisted: currentSave.persisted })
      : null;
    return Object.freeze({ state, runStatus, versionStatus, failure, save, notice });
  }

  /** @param {{ status: "ok"|"mismatch"|"unknown", serverVersion: string|null }} result */
  function setVersionStatus(result) {
    versionStatus = Object.freeze({ status: result.status, serverVersion: result.serverVersion ?? null });
  }

  return Object.freeze({
    start,
    pause,
    resume,
    restart,
    restoreFromSave,
    importSave,
    exportSave,
    advance,
    getSnapshot,
    setVersionStatus,
  });
}

function round(value) {
  return Math.round(value * 10) / 10;
}
