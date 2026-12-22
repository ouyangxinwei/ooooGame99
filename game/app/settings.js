/**
 * @module app/settings
 * Responsibility: the player's settings of this browser (0170, UI design section 8): sound, volume, text size.
 * Owns state: the current settings (kept in storage, never in a save).
 * Public API: createSettings(storage) -> { get(), set(changes) }
 * Depends on: none
 *
 * The sound switch keeps its older key of its own. Without storage the choice holds until the page is closed.
 */
const SOUND_KEY = "silent-realm.sound";
const SETTINGS_KEY = "silent-realm.settings";
export const VOLUME_STEP = 20;

/** @param {{ getItem: Function, setItem: Function }|null} storage */
export function createSettings(storage) {
  let current = Object.freeze({ sound: read(SOUND_KEY) !== "off", ...parse(read(SETTINGS_KEY)) });

  function read(key) {
    try {
      return storage?.getItem(key) ?? null;
    } catch {
      return null;
    }
  }

  function write(key, value) {
    try {
      storage?.setItem(key, value);
    } catch {
      // The choice still holds for this page.
    }
  }

  /** @param {{ sound?: boolean, volume?: number, largeText?: boolean }} changes */
  function set(changes) {
    current = Object.freeze({ ...current, ...changes });
    write(SOUND_KEY, current.sound ? "on" : "off");
    write(SETTINGS_KEY, JSON.stringify({ volume: current.volume, largeText: current.largeText }));
  }

  return Object.freeze({ get: () => current, set });
}

/** Anything unreadable falls back to the defaults. */
function parse(text) {
  let stored = null;
  try {
    stored = JSON.parse(text);
  } catch {
    // Defaults below.
  }
  const volume = Number.isInteger(stored?.volume) ? Math.min(100, Math.max(VOLUME_STEP, stored.volume)) : 100;
  return { volume, largeText: stored?.largeText === true };
}
