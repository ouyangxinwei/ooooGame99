/**
 * @module app/save-store
 * Responsibility: the single local save slot (standard 7.3), behind an injected storage object.
 * Owns state: none (the storage object holds the text).
 * Public API: SAVE_STORAGE_KEY, createSaveStore(storage) -> { read(): string|null, write(text) }
 * Depends on: core/errors
 *
 * The browser passes localStorage; Node tests pass a fake with the same getItem/setItem methods.
 * storage may be null when the browser refuses access; reads then find nothing and writes fail.
 * Every storage exception becomes a RecoverableError so app/ can fall back to a session-only save.
 */
import { RecoverableError } from "../core/errors.js";

export const SAVE_STORAGE_KEY = "silent-realm.save";

/**
 * @param {{ getItem(key: string): string|null, setItem(key: string, value: string): void }|null} storage
 */
export function createSaveStore(storage) {
  /**
   * @returns {string|null} The stored save text, or null when the slot is empty.
   * @throws {RecoverableError} save.storage_read_failed when the storage throws.
   */
  function read() {
    if (!storage) return null;
    try {
      return storage.getItem(SAVE_STORAGE_KEY);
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
    if (!storage) {
      throw new RecoverableError("Local storage is not available", { code: "save.storage_unavailable" });
    }
    try {
      storage.setItem(SAVE_STORAGE_KEY, text);
    } catch (error) {
      throw new RecoverableError(`Writing local save failed: ${error?.message ?? error}`, {
        code: "save.storage_write_failed",
      });
    }
  }

  return Object.freeze({ read, write });
}
