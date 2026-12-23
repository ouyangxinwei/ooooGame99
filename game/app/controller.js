/**
 * @module app/controller
 * Responsibility: own the current GameState and run status; run fixed logic steps; execute the
 *   start / pause / resume / restart / save commands (standard 4.3, 4.4, 5.4, 7).
 * Owns state: current GameState (deep-frozen), run status, version check result, step scheduler,
 *   the control mode, and the "restart pending" mark of a failed encounter (run control, never in
 *   GameState or saves).
 * Public API: createController({ data, checkpointId, seed, logger, saveStore?, now?, controlMode?, manualInput?, onEvents?, canRemind? }) ->
 *   { start, pause, resume, restart, returnToStart, goToNextChapter, setControlMode(mode), restoreFromSave, importSave(text), exportSave(),
 *     advance(elapsedMs), getSnapshot(), setVersionStatus(result) }
 * Depends on: core/control-mode, core/freeze, core/run-status, rules/constants, rules/intents, rules/perception, rules/queries, rules/state,
 *   rules/step, input/autopilot, app/player-notices, app/puzzle-reminder, app/session-saves, app/step-scheduler
 *
 * Uses no browser API, so the whole run loop can be exercised from Node tests.
 *
 * The session save is kept by app/session-saves, and the lines shown to the player by app/player-notices.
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
import { deepFreeze } from "../core/freeze.js";
import { RUN_STATUS } from "../core/run-status.js";
import { planAutopilot } from "../input/autopilot.js";
import { AUTOPILOT_ROUTE, RULE_EVENT, STEP_MS } from "../rules/constants.js";
import { createNextChapterIntent } from "../rules/intents.js";
import { canPerceive } from "../rules/perception.js";
import { getNextChapter } from "../rules/queries.js";
import { createInitialState } from "../rules/state.js";
import { stepGame } from "../rules/step.js";
import { NOTICE, createPlayerNotices } from "./player-notices.js";
import { createPuzzleReminder } from "./puzzle-reminder.js";
import { createSessionSaves } from "./session-saves.js";
import { createStepScheduler } from "./step-scheduler.js";

/** Frames without dropped steps after which dropping counts as over (about a second). */
const CALM_FRAMES = 60;

const MAX_STEPS_PER_FRAME = 5;

export { NOTICE };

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
 *   canRemind: whether the time at a puzzle counts now, which it does not behind a window or when the player wants no reminder.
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
  canRemind = () => true,
}) {
  const scheduler = createStepScheduler({ stepMs: STEP_MS, maxStepsPerFrame: MAX_STEPS_PER_FRAME });
  let state = openingState();
  let runStatus = RUN_STATUS.NOT_STARTED;
  let versionStatus = Object.freeze({ status: "unknown", serverVersion: null });
  let failure = null;
  let dropping = false;
  let calmFrames = 0;
  let restartPending = false;
  // Asked for by a button, in either control mode; taken with the next logic step.
  let nextChapterAsked = false;
  let controlMode = initialControlMode;
  // How often the state was replaced as a whole: what the interface remembers of the old one ends with it.
  let runCount = 0;
  const notices = createPlayerNotices(data);
  const reminder = createPuzzleReminder(data);
  const saves = createSessionSaves({ data, saveStore, now, logger });
  const localProblem = saves.loadLocal();
  if (localProblem) notices.set(localProblem.notice, localProblem.code);

  function openingState() {
    return deepFreeze(createInitialState({ data, checkpointId, seed }));
  }

  function currentPlace() {
    return { areaId: state.progress.areaId, x: round(state.player.x), y: round(state.player.y) };
  }

  function beginAgain() {
    runCount += 1;
    nextChapterAsked = false;
    notices.startRun();
    reminder.startRun();
  }

  /** Start a new run from the opening checkpoint. Only valid before the first start. */
  function start() {
    if (runStatus !== RUN_STATUS.NOT_STARTED) return false;
    state = openingState();
    beginAgain();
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
    beginAgain();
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

  /** Go on to the next chapter, also from the pause menu. False when the player is not that far. */
  function goToNextChapter() {
    if (runStatus !== RUN_STATUS.RUNNING && runStatus !== RUN_STATUS.PAUSED) return false;
    if (getNextChapter(state, data) === null) return false;
    resume();
    nextChapterAsked = true;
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
    const saved = saves.restore();
    if (saved) {
      replaceRunningState(saved);
      saves.logRestored("encounter_failed");
    } else {
      replaceRunningState(openingState());
      logger.info("game.restarted", { checkpointId, mode: "from_opening", cause: "encounter_failed" });
    }
    notices.set(NOTICE.ENCOUNTER_RESTARTED);
  }

  function replaceRunningState(nextState) {
    state = nextState;
    runCount += 1;
    nextChapterAsked = false;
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
    const saved = runStatus === RUN_STATUS.FAILED ? null : saves.restore();
    if (!saved) return false;
    replaceRunningState(saved);
    saves.logRestored("session");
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
    const { state: imported, ...result } = saves.importText(text);
    if (!result.ok) {
      notices.set(NOTICE.IMPORT_REJECTED, result.code);
      return result;
    }
    replaceRunningState(imported);
    notices.set(result.persisted ? (fromSlot ? NOTICE.SLOT_LOADED : NOTICE.IMPORT_OK) : NOTICE.IMPORT_OK_SESSION_ONLY);
    saves.logRestored(fromSlot ? "slot" : "import");
    return result;
  }

  /**
   * Run the logic steps due for this frame. Does nothing unless running.
   * @param {number} elapsedMs Real time since the previous frame.
   * @returns {number} Logic steps executed.
   */
  function advance(elapsedMs) {
    if (runStatus !== RUN_STATUS.RUNNING) return 0;
    const { steps, dropped } = scheduler.advance(elapsedMs);
    noteDropped(dropped);
    for (let i = 0; i < steps; i += 1) {
      // A failure in an earlier step (of this or a previous frame) restarts before this step runs.
      if (restartPending) restartAfterFailure();
      if (!stepOnce()) return i;
    }
    return steps;
  }

  /** One warning when steps begin to be dropped and one when that is over: a slow device drops them every other frame. */
  function noteDropped(dropped) {
    calmFrames = dropped ? 0 : calmFrames + 1;
    if (dropped && !dropping) logger.warn("loop.steps.dropped.started", { maxStepsPerFrame: MAX_STEPS_PER_FRAME });
    else if (dropping && calmFrames >= CALM_FRAMES) logger.warn("loop.steps.dropped.ended", {});
    dropping = dropped || (dropping && calmFrames < CALM_FRAMES);
  }

  function stepOnce() {
    try {
      // Exactly one source per step; a keyboard run passes the autopilot state through unchanged.
      const plan =
        controlMode === CONTROL_MODE.MANUAL
          ? { intents: manualInput.takeIntents(), autopilot: state.autopilot }
          : planInput(state, data);
      const intents = nextChapterAsked ? [...plan.intents, createNextChapterIntent()] : plan.intents;
      nextChapterAsked = false;
      const result = stepGame(state, { ...plan, intents }, data);
      state = deepFreeze(result.state);
      let saveDue = false;
      for (const event of result.events) {
        logEvent(event);
        if (event.type === RULE_EVENT.CHECKPOINT_REACHED && event.context.saveable) saveDue = true;
        // Rules report a failure once; it is acted on before the next logic step.
        if (event.type === RULE_EVENT.ENCOUNTER_FAILED) restartPending = true;
      }
      notices.showStep(result.events, () => controlMode === CONTROL_MODE.MANUAL && canPerceive({ story: state, world: state.world, player: state.player }, data));
      if (controlMode === CONTROL_MODE.MANUAL && canRemind()) reminder.step(state, result.events);
      // Save the state of exactly this step, before the next step of the same frame runs.
      const saveProblem = saveDue ? saves.saveCheckpoint(state, controlMode === CONTROL_MODE.MANUAL) : null;
      if (saveProblem) notices.set(saveProblem);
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
   *   autopilotRoute: "main"|"full", controlMode: "manual"|"autopilot", autoSaveCount: number,
   *   runCount: number, puzzleReminder: boolean }}
   *   Frozen; state is the deep-frozen current GameState.
   */
  function getSnapshot() {
    return Object.freeze({ state, runStatus, versionStatus, failure, save: saves.getSummary(), notice: notices.get(), restartPending, autopilotRoute, controlMode, autoSaveCount: saves.getAutoSaveCount(), runCount, puzzleReminder: reminder.isShown() });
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
    goToNextChapter,
    setControlMode,
    restoreFromSave,
    importSave,
    exportSave: saves.exportText,
    getSaveText: saves.getText,
    advance,
    getSnapshot,
    setVersionStatus,
  });
}

function round(value) {
  return Math.round(value * 10) / 10;
}
