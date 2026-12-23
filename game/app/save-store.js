/**
 * @module app/save-store
 * Responsibility: the single local save slot (standard 7.3), behind an injected storage object.
 * Owns state: none (the storage object holds the text).
 * Public API: SAVE_STORAGE_KEY, ART_STORAGE_KEY, getTrialStorageKey(trial), createSaveStore(storage, key?) -> { read(): string|null, write(text), setAside(text) }
 * Depends on: core/errors
 *
 * The browser passes localStorage; Node tests pass a fake with the same getItem/setItem methods.
 * storage may be null when the browser refuses access; reads then find nothing and writes fail.
 * Every storage exception becomes a RecoverableError so app/ can fall back to a session-only save.
 */
import { RecoverableError } from "../core/errors.js";

export const SAVE_STORAGE_KEY = "silent-realm.save";
/** 0211: ?art=1 has a save of its own, so that looking at new pictures never touches the real one. */
export const ART_STORAGE_KEY = "silent-realm.art-save";
const TRIAL_STORAGE_KEY = "silent-realm.trial-save";

/** Each ?trial= keeps its own save (0143), so that nothing of it reaches the real one or another trial. */
export function getTrialStorageKey(trial) {
  // The shop was the only trial before and keeps its key.
  return trial === "shop" ? TRIAL_STORAGE_KEY : `${TRIAL_STORAGE_KEY}.${trial}`;
}

/**
 * @param {{ getItem(key: string): string|null, setItem(key: string, value: string): void }|null} storage
 */
export function createSaveStore(storage, key = SAVE_STORAGE_KEY) {
  /**
   * @returns {string|null} The stored save text, or null when the slot is empty.
   * @throws {RecoverableError} save.storage_read_failed when the storage throws.
   */
  function read() {
    if (!storage) return null;
    try {
      return storage.getItem(key);
    } catch (error) {
      throw new RecoverableError(`Reading local save failed: ${error?.message ?? error}`, {
        code: "save.storage_read_failed",
      });
    }
  }

  /**
   * Replace the slot. A failed write leaves the previous content untouched (setItem is atomic).
   * @param {string} text
   * @throws {RecoverableError} save.storage_unavailable / save.storage_write_failed.
   */
  function write(text) {
    put(key, text);
  }

  /** Keep a text beside the slot, where no save is ever read from or written to. @throws {RecoverableError} As write. */
  function setAside(text) {
    put(`${key}.unreadable`, text);
  }

  function put(place, text) {
    if (!storage) {
      throw new RecoverableError("Local storage is not available", { code: "save.storage_unavailable" });
    }
    try {
      storage.setItem(place, text);
    } catch (error) {
      throw new RecoverableError(`Writing local save failed: ${error?.message ?? error}`, {
        code: "save.storage_write_failed",
      });
    }
  }

  return Object.freeze({ read, write, setAside });
}
