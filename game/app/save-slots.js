/**
 * @module app/save-slots
 * Responsibility: the few manual save slots (0170, UI design section 7): each keeps a copy of a checkpoint save.
 * Owns state: none (the storage object holds the texts).
 * Public API: createSaveSlots({ storage, keyPrefix, data, logger }) -> { list(), write(index, text), read(index) }
 * Depends on: app/save-store, core/errors, save/save-codec, save/save-errors
 *
 * A slot holds the same text as an exported save, so upgrades and checks of old saves apply to it unchanged.
 */
import { RecoverableError } from "../core/errors.js";
import { readSaveText } from "../save/save-codec.js";
import { SAVE_ERROR } from "../save/save-errors.js";
import { createSaveStore } from "./save-store.js";

const SLOT_COUNT = 3;

/** @param {{ storage: object|null, keyPrefix: string, data: object, logger: object }} options */
export function createSaveSlots({ storage, keyPrefix, data, logger }) {
  const stores = Array.from({ length: SLOT_COUNT }, (_, index) => createSaveStore(storage, `${keyPrefix}.slot-${index + 1}`));

  /** @returns {({ save: object }|{ code: string }|null)[]} Per slot: its save, why it cannot be used, or empty. */
  function list() {
    return stores.map((store, index) => {
      try {
        const text = store.read();
        return text === null || text === undefined ? null : { save: readSaveText(text, data).save };
      } catch (error) {
        if (!(error instanceof RecoverableError)) throw error;
        if (error.code === SAVE_ERROR.UNEXPECTED) logger.error("save.slot.failed", { slot: index + 1, code: error.code }, error.cause);
        return { code: error.code };
      }
    });
  }

  /** @returns {boolean} False when the browser did not take it; what was in the slot stays. */
  function write(index, text) {
    try {
      stores[index].write(text);
      logger.info("save.slot.written", { slot: index + 1 });
      return true;
    } catch (error) {
      if (!(error instanceof RecoverableError)) throw error;
      logger.warn("save.slot.write_failed", { slot: index + 1, code: error.code });
      return false;
    }
  }

  /** @returns {string|null} Null when the browser no longer gives it; the import then says so. */
  function read(index) {
    try {
      return stores[index].read();
    } catch (error) {
      if (!(error instanceof RecoverableError)) throw error;
      logger.warn("save.slot.read_failed", { slot: index + 1, code: error.code });
      return null;
    }
  }

  return Object.freeze({ list, write, read });
}
