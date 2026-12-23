/**
 * @module rules/visibility
 * Responsibility: the one rule for things that are there only before or after something happened, so that what can be
 *   touched and what is drawn never differ.
 * Owns state: none (pure functions).
 * Public API: isShown(item, flags) -> boolean
 * Depends on: none
 */

/**
 * @param {{ showWhenFlag?: string, showWhenAlso?: string, hideWhenFlag?: string }} item showWhenAlso: a second flag it waits for.
 * @param {Record<string, boolean>} flags
 * @returns {boolean}
 */
export function isShown({ showWhenFlag, showWhenAlso, hideWhenFlag }, flags) {
  return [showWhenFlag, showWhenAlso].every((flagId) => flagId === undefined || flags[flagId] === true) && (hideWhenFlag === undefined || flags[hideWhenFlag] !== true);
}
