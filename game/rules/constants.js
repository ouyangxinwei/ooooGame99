/**
 * @module rules/constants
 * Responsibility: timing and phase constants shared by rules, autopilot and the app step scheduler.
 * Owns state: none.
 * Public API: STEP_SECONDS, STEP_MS, AUTOPILOT_PHASE, RULE_EVENT
 * Depends on: none
 */

/** Fixed logic step (D-012): 1/60 s, independent of the render frame rate. */
export const STEP_SECONDS = 1 / 60;
export const STEP_MS = 1000 / 60;

/**
 * Autopilot phases stored in GameState.autopilot.phase. "paused" is deliberately absent:
 * pausing is run control owned by app/ and never enters game state (standard 5.4.3).
 */
export const AUTOPILOT_PHASE = Object.freeze({
  IDLE: "idle",
  RUNNING: "running",
  ARRIVED: "arrived",
  STUCK: "stuck",
});

/** Event types returned by rules/step; the debug panel's "recent events" shows only these. */
export const RULE_EVENT = Object.freeze({
  AREA_ENTERED: "area.entered",
  CHECKPOINT_REACHED: "checkpoint.reached",
  AUTOPILOT_PHASE_CHANGED: "autopilot.phase.changed",
  AUTOPILOT_STUCK: "autopilot.stuck",
  AUTOPILOT_WAYPOINT_REACHED: "autopilot.waypoint.reached",
});
