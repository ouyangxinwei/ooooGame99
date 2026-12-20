/**
 * @module app/step-scheduler
 * Responsibility: turn real elapsed time into a whole number of fixed logic steps (standard 5.5).
 * Owns state: the time accumulator of the running session (runtime only, never saved).
 * Public API: createStepScheduler({ stepMs, maxStepsPerFrame }) -> { advance(elapsedMs), reset() }
 * Depends on: none
 */

// Absorbs float error so that frames of exactly stepMs always yield one step.
const EPSILON_MS = 1e-6;

/**
 * @param {{ stepMs: number, maxStepsPerFrame: number }} options
 */
export function createStepScheduler({ stepMs, maxStepsPerFrame }) {
  let accumulatedMs = 0;
  return {
    /**
     * @param {number} elapsedMs Real time since the previous frame; negative or invalid counts as 0.
     * @returns {{ steps: number, dropped: boolean }} Steps to run now; dropped is true when the
     *   backlog exceeded maxStepsPerFrame and the excess time was discarded.
     */
    advance(elapsedMs) {
      if (Number.isFinite(elapsedMs) && elapsedMs > 0) {
        accumulatedMs += elapsedMs;
      }
      const due = Math.floor((accumulatedMs + EPSILON_MS) / stepMs);
      if (due > maxStepsPerFrame) {
        accumulatedMs = 0;
        return { steps: maxStepsPerFrame, dropped: true };
      }
      accumulatedMs = Math.max(0, accumulatedMs - due * stepMs);
      return { steps: due, dropped: false };
    },
    /** Forget accumulated time, e.g. on resume, so paused time is never replayed. */
    reset() {
      accumulatedMs = 0;
    },
  };
}
