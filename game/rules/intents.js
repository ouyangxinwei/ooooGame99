/**
 * @module rules/intents
 * Responsibility: the complete list of input intent types and their constructors (standard 5.2).
 * Owns state: none.
 * Public API: INTENT_TYPE, createMoveIntent(dx, dy)
 * Depends on: none
 *
 * Every input source (autopilot now, keyboard/touch later) must produce only these objects.
 * Rules never look at which source produced an intent.
 */
export const INTENT_TYPE = Object.freeze({
  MOVE: "move",
});

/**
 * @param {number} dx Desired direction on x; the vector is normalized by rules if longer than 1.
 * @param {number} dy Desired direction on y.
 * @returns {{ type: "move", dx: number, dy: number }}
 * @throws {TypeError} When a component is not a finite number.
 */
export function createMoveIntent(dx, dy) {
  if (!Number.isFinite(dx) || !Number.isFinite(dy)) {
    throw new TypeError(`Move intent needs finite numbers, got (${dx}, ${dy})`);
  }
  return { type: INTENT_TYPE.MOVE, dx, dy };
}
