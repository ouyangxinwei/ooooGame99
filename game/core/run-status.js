/**
 * @module core/run-status
 * Responsibility: names of the run-control states owned by app/ and displayed by ui/.
 * Owns state: none.
 * Public API: RUN_STATUS
 * Depends on: none
 *
 * Run status is not game state: it is never stored in GameState or saves (standard 5.4.3).
 * It lives in core/ only so that app/ and ui/ share the names without importing each other.
 */
export const RUN_STATUS = Object.freeze({
  NOT_STARTED: "not_started",
  RUNNING: "running",
  PAUSED: "paused",
  FAILED: "failed",
});
