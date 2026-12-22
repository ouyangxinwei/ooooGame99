/**
 * @module input/menu-input
 * Responsibility: hand intents chosen in a menu (0136: the bag) to the next logic step.
 * Owns state: intents not yet taken (interface state only, never saved).
 * Public API: createMenuInput() -> { request(intent), takeIntents(), clear() }
 * Depends on: none
 */
export function createMenuInput() {
  let waiting = [];
  return Object.freeze({
    request(intent) {
      waiting.push(intent);
    },
    takeIntents() {
      const intents = waiting;
      waiting = [];
      return intents;
    },
    clear() {
      waiting = [];
    },
  });
}
