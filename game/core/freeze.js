/**
 * @module core/freeze
 * Responsibility: deep-freeze plain data so read-only snapshots and static data cannot be mutated.
 * Owns state: none.
 * Public API: deepFreeze(value) -> value
 * Depends on: none
 */

/**
 * Freeze an object/array and everything reachable from it. Already-frozen branches are skipped,
 * which keeps re-freezing a mostly shared state tree cheap.
 * @template T
 * @param {T} value Plain data (objects, arrays, primitives).
 * @returns {T} The same value, frozen.
 */
export function deepFreeze(value) {
  if (value === null || typeof value !== "object" || Object.isFrozen(value)) {
    return value;
  }
  Object.freeze(value);
  for (const key of Object.keys(value)) {
    deepFreeze(value[key]);
  }
  return value;
}
