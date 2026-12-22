/**
 * @module app/controller
 * Responsibility: own the current GameState and run status; run fixed logic steps; execute the
 *   start / pause / resume / restart / save commands (standard 4.3, 4.4, 5.4, 7).
 * Owns state: current GameState (deep-frozen), run status, version check result, step scheduler,
 *   the session save (latest valid save object and whether it reached local storage), last notice,
 *   the control mode, and the "restart pending" mark of a failed encounter (run control, never in
 *   GameState or saves).
 * Public API: createController({ data, checkpointId, seed, logger, saveStore?, now?, controlMode?, manualInput?, onEvents? }) ->
 *   { start, pause, resume, restart, returnToStart, setControlMode(mode), restoreFromSave, importSave(text), exportSave(),
 *     advance(elapsedMs), getSnapshot(), setVersionStatus(result) }
 * Depends on: core/control-mode, core/errors, core/freeze, core/run-status, core/version, rules/constants, rules/perception, rules/state,
 *   rules/step, input/autopilot, save/save-codec, app/reward-notice, app/step-scheduler
 *
 * Uses no browser API, so the whole run loop can be exercised from Node tests.
 *
 * Save priority (0030 section 4.4): "restart from save" and "export" always use the session save.
 * It is loaded from local storage at creation, and replaced by each checkpoint save or valid import.
 * When the local write fails, the session save is kept and marked persisted: false (session only).
 *
 * Control mode (0040 section 3.2): each step takes intents from exactly one source, the keyboard or the
 * autopilot. The mode is chosen before a run starts and locked until returnToStart. A keyboard run leaves
 * state.autopilot alone; its saves hold the autopilot state of their checkpoint, so either mode loads them.
 *
 * Encounter failure (0036 decision 3): the step that reports encounter.failed marks a restart as pending;
 * before the next logic step runs (so after "resume" when paused meanwhile) the controller restores the
 * session save, or the opening state without one, exactly like "restart from save", and the run is
 * running again. Every other state replacement (restore, restart, import) clears the mark, so one failure
 * restarts once. An encounter failure is gameplay, not an error: the run status never becomes "failed".
 */
import { CONTROL_MODE } from "../core/control-mode.js";
import { RecoverableError } from "../core/errors.js";
import { deepFreeze } from "../core/freeze.js";
import { RUN_STATUS } from "../core/run-status.js";
import { GAME_VERSION } from "../core/version.js";
import { planAutopilot } from "../input/autopilot.js";
import { AUTOPILOT_ROUTE, RULE_EVENT, STEP_MS } from "../rules/constants.js";
import { canPerceive } from "../rules/perception.js";
import { createCheckpointAutopilot, createInitialState } from "../rules/state.js";
import { stepGame } from "../rules/step.js";
import {
  deserializeSave,
  readSaveText,
  saveToText,
  serializeSave,
  summarizeSave,
} from "../save/save-codec.js";
import { validateSave } from "../save/save-validation.js";
import { describeRewards } from "./reward-notice.js";
import { createStepScheduler } from "./step-scheduler.js";

const MAX_STEPS_PER_FRAME = 5;

/** Kinds of player-visible notices; ui/ maps them to text. */
export const NOTICE = Object.freeze({
  LOCAL_INVALID: "local_invalid",
  LOCAL_READ_FAILED: "local_read_failed",
  WRITE_FAILED: "write_failed",
  IMPORT_OK: "import_ok",
  // 0170: a manual slot was read; it goes the same way as an import.
  SLOT_LOADED: "slot_loaded",
  IMPORT_OK_SESSION_ONLY: "import_ok_session_only",
  IMPORT_REJECTED: "import_rejected",
  // 0036: shown after the automatic restart that follows a failed encounter.
  ENCOUNTER_RESTARTED: "encounter_restarted",
  // Why an interaction or exit was refused; code is the event or exit id, message the finished text.
  INTERACTION_HINT: "interaction_hint",
  // 0133: items, experience or a level gained; message is the finished line.
  REWARD: "reward",
  // 0168: the first time in a run that the perceive action can be used.
  PERCEIVE_HINT: "perceive_hint",
});

/** The same hint is not shown again while the last one is still on screen (about 5 s of steps). */
const HINT_REPEAT_STEPS = Math.round(5000 / STEP_MS);

/**
 * @param {{ data: object, checkpointId: string, seed: number, logger: object,
 *   saveStore?: { read(): string|null, write(text: string): void }|null, now?: () => string,
 *   autopilotRoute?: "main"|"full",
 *   planInput?: (state: object, data: object) => { intents: object[], autopilot: object },
 *   controlMode?: "manual"|"autopilot", manualInput?: { takeIntents(): object[], clear(): void } }} options
 *   saveStore defaults to none (every save is session only); now returns an ISO time for createdAt.
 *   autopilotRoute (0093) defaults to the main line; "full" also follows the detours (optional content).
 *   planInput defaults to the autopilot on that route; tests pass another one.
 *   onEvents(events) is told every step's rule events, for sound and windows; it must not throw.
 *   manualInput (input/keyboard) is the source of a manual run.
 * @throws {FatalError} When the initial state cannot be built from data.
 */
export function createController({
  data,
  checkpointId,
  seed,
  logger,
  saveStore = null,
  now = () => new Date().toISOString(),
  autopilotRoute = AUTOPILOT_ROUTE.MAIN,
  planInput = (state, gameData) => planAutopilot(state, gameData, { route: autopilotRoute }),
  controlMode: initialControlMode = CONTROL_MODE.AUTOPILOT,
  manualInput = null,
  onEvents = () => {},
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
  let noticeAtStep = 0;
  let stepCount = 0;
  let hintShownAtStep = -Infinity;
  let perceiveHintShown = false;
  let restartedAtStep = -Infinity;
  // Checkpoint saves that reached local storage, so that the page can tell the player of each.
  let autoSaveCount = 0;
  let restartPending = false;
  let controlMode = initialControlMode;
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
    perceiveHintShown = false;
    scheduler.reset();
    manualInput?.clear();
    runStatus = RUN_STATUS.RUNNING;
    logger.info("game.started", { checkpointId, areaId: state.progress.areaId, controlMode });
    return true;
  }

  /** Stop logic steps; rendering continues. Game state is untouched. */
  function pause() {
    if (runStatus !== RUN_STATUS.RUNNING) return false;
    runStatus = RUN_STATUS.PAUSED;
    manualInput?.clear();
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
    restartPending = false;
    perceiveHintShown = false;
    scheduler.reset();
    manualInput?.clear();
    runStatus = RUN_STATUS.RUNNING;
    logger.info("game.restarted", { checkpointId, mode: "from_opening" });
    return true;
  }

  /** End the run and go back to the start screen, where the control mode can be changed. Saves stay. */
  function returnToStart() {
    if (runStatus !== RUN_STATUS.RUNNING && runStatus !== RUN_STATUS.PAUSED) return false;
    logger.info("game.returned_to_start", currentPlace());
    state = openingState();
    restartPending = false;
    scheduler.reset();
    manualInput?.clear();
    runStatus = RUN_STATUS.NOT_STARTED;
    return true;
  }

  /** @param {"manual"|"autopilot"} mode Only before a run starts; manual needs a manualInput. */
  function setControlMode(mode) {
    if (runStatus !== RUN_STATUS.NOT_STARTED || !Object.values(CONTROL_MODE).includes(mode)) return false;
    if (mode === CONTROL_MODE.MANUAL && !manualInput) return false;
    controlMode = mode;
    return true;
  }

  /**
   * The automatic restart after a failed encounter: the nearest save actually held (the session save),
   * or the opening when there is none (only possible in tests). Runs once per failure.
   */
  function restartAfterFailure() {
    restartPending = false;
    if (currentSave) {
      replaceRunningState(deepFreeze(deserializeSave(currentSave.save, data)));
      logger.info("save.restored", { source: "encounter_failed", ...summarizeSave(currentSave.save) });
    } else {
      replaceRunningState(openingState());
      logger.info("game.restarted", { checkpointId, mode: "from_opening", cause: "encounter_failed" });
    }
    restartedAtStep = stepCount;
    setNotice(NOTICE.ENCOUNTER_RESTARTED);
  }

  function setNotice(kind, code = null, message = null) {
    noticeId += 1;
    noticeAtStep = stepCount;
    notice = Object.freeze(message === null ? { id: noticeId, kind, code } : { id: noticeId, kind, code, message });
  }

  /** A refusal whose rule event carries a hint for the player; nothing else changes. */
  function showInteractionHint({ hint, eventId, exitId }) {
    const repeated = notice?.kind === NOTICE.INTERACTION_HINT && notice.message === hint && stepCount - hintShownAtStep < HINT_REPEAT_STEPS;
    if (repeated) return;
    hintShownAtStep = stepCount;
    setNotice(NOTICE.INTERACTION_HINT, exitId ?? eventId, hint);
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
    // A save holds its checkpoint's own plan step. The autopilot may pass a checkpoint on another step, for
    // instance on its way back through the village.
    const checkpoint = data.checkpoints[state.progress.checkpointId];
    const onItsStep = state.autopilot.planId === checkpoint.planId && state.autopilot.stepIndex === checkpoint.planStepIndex;
    const saved =
      controlMode === CONTROL_MODE.MANUAL || !onItsStep ? { ...state, autopilot: createCheckpointAutopilot(checkpoint, data) } : state;
    const save = serializeSave(saved, { createdAt: now(), gameVersion: GAME_VERSION });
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
    if (persisted) autoSaveCount += 1;
    else setNotice(NOTICE.WRITE_FAILED);
  }

  function replaceRunningState(nextState) {
    state = nextState;
    restartPending = false;
    failure = null;
    scheduler.reset();
    manualInput?.clear();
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
   * @param {{ fromSlot?: boolean }} [options] Whether the text comes from a manual save slot.
   * @returns {{ ok: true, persisted: boolean } | { ok: false, code: string }}
   */
  function importSave(text, { fromSlot = false } = {}) {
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
    setNotice(persisted ? (fromSlot ? NOTICE.SLOT_LOADED : NOTICE.IMPORT_OK) : NOTICE.IMPORT_OK_SESSION_ONLY);
    logger.info("save.restored", { source: fromSlot ? "slot" : "import", ...summarizeSave(save) });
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
      // A failure in an earlier step (of this or a previous frame) restarts before this step runs.
      if (restartPending) restartAfterFailure();
      if (!stepOnce()) return i;
    }
    return steps;
  }

  function stepOnce() {
    try {
      // Exactly one source per step; a keyboard run passes the autopilot state through unchanged.
      const plan =
        controlMode === CONTROL_MODE.MANUAL
          ? { intents: manualInput.takeIntents(), autopilot: state.autopilot }
          : planInput(state, data);
      const result = stepGame(state, plan, data);
      state = deepFreeze(result.state);
      stepCount += 1;
      let saveDue = false;
      for (const event of result.events) {
        logEvent(event);
        if (event.type === RULE_EVENT.CHECKPOINT_REACHED && event.context.saveable) saveDue = true;
        // Rules report a failure once; it is acted on before the next logic step.
        if (event.type === RULE_EVENT.ENCOUNTER_FAILED) restartPending = true;
        // Walking straight back into the fight must not replace the notice that says it restarted.
        const readingRestart = event.type === RULE_EVENT.ENCOUNTER_STARTED && stepCount - restartedAtStep < HINT_REPEAT_STEPS;
        if (event.context.hint && !readingRestart) showInteractionHint(event.context);
      }
      const gained = describeRewards(result.events, data);
      // The line of a won encounter comes with its reward: a second notice would replace the first.
      const won = result.events.find((event) => event.type === RULE_EVENT.ENCOUNTER_COMPLETED)?.context.hint;
      if (gained) setNotice(NOTICE.REWARD, null, won ? `${won} ${gained}` : gained);
      // Last and patient: it never cuts off another notice, and none of the same step can replace it.
      const free = notice === null || stepCount - noticeAtStep >= HINT_REPEAT_STEPS;
      if (!perceiveHintShown && free && controlMode === CONTROL_MODE.MANUAL && canPerceive({ story: state, world: state.world, player: state.player }, data)) {
        perceiveHintShown = true;
        setNotice(NOTICE.PERCEIVE_HINT);
      }
      // Save the state of exactly this step, before the next step of the same frame runs.
      if (saveDue) saveAtCheckpoint();
      if (result.events.length > 0) onEvents(result.events);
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
   *   notice: { id: number, kind: string, code: string|null, message?: string }|null, restartPending: boolean,
   *   autopilotRoute: "main"|"full", controlMode: "manual"|"autopilot", autoSaveCount: number }}
   *   Frozen; state is the deep-frozen current GameState.
   */
  function getSnapshot() {
    const save = currentSave
      ? Object.freeze({ ...summarizeSave(currentSave.save), persisted: currentSave.persisted })
      : null;
    return Object.freeze({ state, runStatus, versionStatus, failure, save, notice, restartPending, autopilotRoute, controlMode, autoSaveCount });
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
    returnToStart,
    setControlMode,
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
