/**
 * @module app/puzzle-reminder
 * Responsibility: notice that the player has been at an unsolved puzzle for long and tell them once that there are
 *   hints (0185, design puzzle-design section 2.1).
 * Owns state: per puzzle how long and how often it was tried, and which reminder shows (never GameState or a save).
 * Public API: createPuzzleReminder(data) -> { step(state, events), startRun(), isShown() }
 * Depends on: rules/constants, rules/puzzle-hints, rules/queries
 */
import { RULE_EVENT, STEP_MS } from "../rules/constants.js";
import { getOpenHint } from "../rules/puzzle-hints.js";
import { getActiveDialogue } from "../rules/queries.js";

const SHOWN_STEPS = Math.round(5000 / STEP_MS);

/**
 * @param {object} data Frozen game data.
 * @returns {{ step: Function, startRun: Function, isShown: () => boolean }} Counts steps and tries at the puzzle nearby.
 */
export function createPuzzleReminder(data) {
  const { remindSteps, remindResets } = data.config.puzzleHints;
  let tries = new Map();
  let shownSteps = 0;
  let shownFor = null;

  /** Called for every logic step in which the player is at the controls: not while a window is open. */
  function step(state, events) {
    // The line is not seen during a talk either.
    if (getActiveDialogue(state, data)) return;
    if (shownSteps > 0) shownSteps -= 1;
    const hint = getOpenHint(state, data);
    if (hint !== shownFor) shownSteps = 0;
    if (!hint) return;
    const seen = tries.get(hint.id) ?? { steps: 0, resets: 0, reminded: false };
    const resets = events.filter(({ type, context }) => type === RULE_EVENT.PUZZLE_RESET && data.puzzles[context.puzzleId].eventId === hint.eventId).length;
    const next = { ...seen, steps: seen.steps + 1, resets: seen.resets + resets };
    if (!seen.reminded && (next.steps >= remindSteps || next.resets >= remindResets)) {
      next.reminded = true;
      shownSteps = SHOWN_STEPS;
      shownFor = hint;
    }
    tries.set(hint.id, next);
  }

  /** A run from the opening begins to count again. */
  function startRun() {
    tries = new Map();
    shownSteps = 0;
  }

  return Object.freeze({ step, startRun, isShown: () => shownSteps > 0 });
}
