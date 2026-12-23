/**
 * @module rules/event-status
 * Responsibility: tell whether an event has happened, also while the player reads it once more.
 * Owns state: none (pure functions).
 * Public API: isEventDone(entry) -> boolean
 * Depends on: rules/constants
 */
import { EVENT_STATUS } from "./constants.js";

/**
 * Reading a finished clue again puts its entry back to "in progress" with review set (rules/story); what it gave or
 * changed stays as it is.
 * @param {{ status: string, review?: boolean }} [entry] An entry of state.events; undefined when nothing happened yet.
 * @returns {boolean}
 */
export function isEventDone(entry) {
  return entry?.status === EVENT_STATUS.COMPLETED || entry?.review === true;
}
