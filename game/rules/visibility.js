/**
 * @module rules/visibility
 * Responsibility: the one rule for things that are there only before or after something happened, so that what can be
 *   touched and what is drawn never differ.
 * Owns state: none (pure functions).
 * Public API: isShown(item, flags) -> boolean
 * Depends on: none
 */

/**
 * @param {{ showWhenFlag?: string, hideWhenFlag?: string }} item
 * @param {Record<string, boolean>} flags
 * @returns {boolean}
 */
export function isShown({ showWhenFlag, hideWhenFlag }, flags) {
  return (showWhenFlag === undefined || flags[showWhenFlag] === true) && (hideWhenFlag === undefined || flags[hideWhenFlag] !== true);
}
