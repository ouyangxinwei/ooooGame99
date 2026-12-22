/**
 * @module core/sound-event
 * Responsibility: names of what can be heard besides rule events (0173): the player's steps, windows, saving.
 * Owns state: none.
 * Public API: SOUND_EVENT, SOUND_GROUP
 * Depends on: none
 *
 * data/sounds uses them in its cues like rule events. app/sound-watcher and app/page-sound report them.
 */
export const SOUND_EVENT = Object.freeze({
  // context.ground: "stone" or "earth".
  STEP: "player.step",
  WINDOW_OPENED: "window.opened",
  WINDOW_CLOSED: "window.closed",
  // context.ok: whether it was written.
  SAVED: "save.written",
});

/** The groups with a volume of their own in the settings. */
export const SOUND_GROUP = Object.freeze({ EFFECTS: "effects", AMBIENCE: "ambience" });
