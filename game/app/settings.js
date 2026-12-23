/**
 * @module app/settings
 * Responsibility: the player's settings of this browser (0170, UI design section 8): sound, volumes, text size.
 * Owns state: the current settings (kept in storage, never in a save).
 * Public API: createSettings(storage, logger) -> { get(), set(changes) }
 * Depends on: none
 *
 * The sound switch keeps its older key of its own. Without storage the choice holds until the page is closed.
 */
const SOUND_KEY = "silent-realm.sound";
const SETTINGS_KEY = "silent-realm.settings";
export const VOLUME_STEP = 20;

/**
 * @param {{ getItem: Function, setItem: Function }|null} storage
 * @param {object} logger
 */
export function createSettings(storage, logger) {
  let writeFailed = false;
  let current = Object.freeze({ sound: read(SOUND_KEY) !== "off", ...parse(read(SETTINGS_KEY), logger) });

  function read(key) {
    try {
      return storage?.getItem(key) ?? null;
    } catch (error) {
      logger.warn("settings.read.failed", { key }, error);
      return null;
    }
  }

  function write(key, value) {
    try {
      storage?.setItem(key, value);
    } catch (error) {
      // The choice still holds for this page. Said once, not at every change.
      if (!writeFailed) logger.warn("settings.write.failed", { key }, error);
      writeFailed = true;
    }
  }

  /** @param {{ sound?: boolean, volume?: number, effects?: number, ambience?: number, largeText?: boolean, puzzleReminder?: boolean }} changes Volumes in percent. */
  function set(changes) {
    current = Object.freeze({ ...current, ...changes });
    write(SOUND_KEY, current.sound ? "on" : "off");
    write(SETTINGS_KEY, JSON.stringify({ volume: current.volume, effects: current.effects, ambience: current.ambience, largeText: current.largeText, puzzleReminder: current.puzzleReminder }));
  }

  return Object.freeze({ get: () => current, set });
}

/** Anything unreadable falls back to the defaults. */
function parse(text, logger) {
  let stored = null;
  try {
    stored = JSON.parse(text);
  } catch (error) {
    // Defaults below.
    logger.warn("settings.invalid", {}, error);
  }
  // The volume of everything cannot be turned down to nothing: that is what the switch is for. A group can.
  const percent = (value, least) => (Number.isInteger(value) ? Math.min(100, Math.max(least, value)) : 100);
  return { volume: percent(stored?.volume, VOLUME_STEP), effects: percent(stored?.effects, 0), ambience: percent(stored?.ambience, 0), largeText: stored?.largeText === true, puzzleReminder: stored?.puzzleReminder !== false };
}
