/**
 * @module input/manual-input
 * Responsibility: join the devices of a manual run (keyboard, touch, menus) into the one source app/ reads.
 * Owns state: none.
 * Public API: combineInputs(sources) -> { takeIntents(), clear() }
 * Depends on: rules/intents
 */
import { INTENT_TYPE } from "../rules/intents.js";

/** @param {Array<{ takeIntents(): object[], clear(): void }>} sources In order of priority for movement. */
export function combineInputs(sources) {
  return Object.freeze({
    /** Rules apply every move intent, so two devices moving at once must not double the speed. */
    takeIntents() {
      const all = sources.flatMap((source) => source.takeIntents());
      const firstMove = all.find((intent) => intent.type === INTENT_TYPE.MOVE);
      return all.filter((intent) => intent.type !== INTENT_TYPE.MOVE || intent === firstMove);
    },
    clear() {
      for (const source of sources) source.clear();
    },
  });
}
