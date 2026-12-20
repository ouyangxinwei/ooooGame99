/**
 * @module app/controller
 * Responsibility: own the current GameState and run status; run fixed logic steps; execute the
 *   start / pause / resume / restart commands (standard 4.3, 4.4, 5.4).
 * Owns state: current GameState (deep-frozen), run status, version check result, step scheduler.
 * Public API: createController({ data, checkpointId, seed, logger }) ->
 *   { start, pause, resume, restart, advance(elapsedMs), getSnapshot(), setVersionStatus(result) }
 * Depends on: core/freeze, core/run-status, rules/constants, rules/state, rules/step, input/autopilot,
 *   app/step-scheduler
 *
 * Uses no browser API, so the whole run loop can be exercised from Node tests.
 */
import { deepFreeze } from "../core/freeze.js";
import { RUN_STATUS } from "../core/run-status.js";
import { planAutopilot } from "../input/autopilot.js";
import { STEP_MS } from "../rules/constants.js";
import { createInitialState } from "../rules/state.js";
import { stepGame } from "../rules/step.js";
import { createStepScheduler } from "./step-scheduler.js";

const MAX_STEPS_PER_FRAME = 5;

/**
 * @param {{ data: object, checkpointId: string, seed: number, logger: object }} options
 * @throws {FatalError} When the initial state cannot be built from data.
 */
export function createController({ data, checkpointId, seed, logger }) {
  const scheduler = createStepScheduler({ stepMs: STEP_MS, maxStepsPerFrame: MAX_STEPS_PER_FRAME });
  let state = openingState();
  let runStatus = RUN_STATUS.NOT_STARTED;
  let versionStatus = Object.freeze({ status: "unknown", serverVersion: null });
  let failure = null;
  let dropping = false;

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
   * Rebuild the complete opening state with createInitialState and run again.
   * This is "restart from opening", not "restart from a saved checkpoint" (MPG plan 3.1.4),
   * which needs the save system of a later task.
   */
  function restart() {
    if (runStatus !== RUN_STATUS.RUNNING && runStatus !== RUN_STATUS.PAUSED) return false;
    state = openingState();
    scheduler.reset();
    runStatus = RUN_STATUS.RUNNING;
    logger.info("game.restarted", { checkpointId, mode: "from_opening" });
    return true;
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
      for (const event of result.events) {
        logEvent(event);
      }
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
   * @returns {{ state: object, runStatus: string, versionStatus: object, failure: object|null }}
   *   Frozen; state is the deep-frozen current GameState.
   */
  function getSnapshot() {
    return Object.freeze({ state, runStatus, versionStatus, failure });
  }

  /** @param {{ status: "ok"|"mismatch"|"unknown", serverVersion: string|null }} result */
  function setVersionStatus(result) {
    versionStatus = Object.freeze({ status: result.status, serverVersion: result.serverVersion ?? null });
  }

  return Object.freeze({ start, pause, resume, restart, advance, getSnapshot, setVersionStatus });
}

function round(value) {
  return Math.round(value * 10) / 10;
}
