/**
 * @module save/save-errors
 * Responsibility: the reason codes for rejected saves and a helper to raise them.
 * Owns state: none.
 * Public API: SAVE_ERROR, rejectSave(code, message, context)
 * Depends on: core/errors
 *
 * Rejections are recoverable (standard 9.1): the caller keeps the current state and shows a message.
 */
import { RecoverableError } from "../core/errors.js";

export const SAVE_ERROR = Object.freeze({
  NOT_JSON: "save.not_json",
  MISSING_FIELD: "save.missing_field",
  INVALID_TYPE: "save.invalid_type",
  VERSION_INVALID: "save.version_invalid",
  VERSION_TOO_NEW: "save.version_too_new",
  VERSION_TOO_OLD: "save.version_too_old",
  CHECKPOINT_UNKNOWN: "save.checkpoint_unknown",
  CHECKPOINT_NOT_SAVEABLE: "save.checkpoint_not_saveable",
  CHECKPOINT_MISMATCH: "save.checkpoint_mismatch",
  AREA_UNKNOWN: "save.area_unknown",
  POSITION_BLOCKED: "save.position_blocked",
  ROUTE_INVALID: "save.route_invalid",
  AUTOPILOT_INVALID: "save.autopilot_invalid",
  BUILD_INVALID: "save.build_invalid",
  PUZZLE_INVALID: "save.puzzle_invalid",
  RNG_INVALID: "save.rng_invalid",
  STORY_INVALID: "save.story_invalid",
  STORY_INCONSISTENT: "save.story_inconsistent",
  EVENT_IN_PROGRESS: "save.event_in_progress",
  // Not a known kind of damage: checking the save itself went wrong.
  UNEXPECTED: "save.unexpected",
});

/**
 * @param {string} code One of SAVE_ERROR.
 * @param {string} message Technical description for logs.
 * @param {object} [context] Small identifiers only (never the save itself).
 * @throws {RecoverableError} Always.
 */
export function rejectSave(code, message, context = {}) {
  throw new RecoverableError(message, { code, context: boundContext(context) });
}

const MAX_CONTEXT_TEXT = 64;

/** Values may come from an untrusted file: keep logs small (standard 8.5). */
function boundContext(context) {
  const bounded = {};
  for (const [key, value] of Object.entries(context)) {
    if (typeof value === "number" || typeof value === "boolean" || value === null) bounded[key] = value;
    else if (typeof value === "string") bounded[key] = value.length > MAX_CONTEXT_TEXT ? `${value.slice(0, MAX_CONTEXT_TEXT)}…` : value;
    else bounded[key] = `<${typeof value}>`;
  }
  return bounded;
}
