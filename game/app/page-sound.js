/**
 * @module app/page-sound
 * Responsibility: the sound of the page: the player and the watcher with the browser's audio and the settings
 *   (0174, taken out of app/bootstrap without a change).
 * Owns state: none beyond the references of its parts.
 * Public API: createPageSound(win, data, settings, options) -> { handleEvents(events), update(snapshot, windowDepth),
 *   saved(ok), applySettings(), quiet() }
 * Depends on: core/logger, core/sound-event, app/sound-player, app/sound-watcher
 */
import { createLogger } from "../core/logger.js";
import { SOUND_EVENT } from "../core/sound-event.js";
import { createSoundPlayer } from "./sound-player.js";
import { createSoundWatcher } from "./sound-watcher.js";

/**
 * @param {Window} win
 * @param {object} data Frozen game data.
 * @param {{ get: () => object }} settings app/settings.
 * @param {{ artPreview?: boolean }} [options] artPreview: also play the recordings that are still being made.
 * @returns {{ handleEvents: Function, update: Function, saved: Function, applySettings: Function, quiet: Function }}
 */
export function createPageSound(win, data, settings, { artPreview = false } = {}) {
  const player = createSoundPlayer({
    data,
    createContext: () => new (win.AudioContext ?? win.webkitAudioContext)(),
    loadFile: async (file) => {
      // A recording just replaced must be heard at the next reload.
      const response = await win.fetch(new URL(`../${file}`, import.meta.url), artPreview ? { cache: "no-store" } : {});
      if (!response.ok) throw new Error(`${file}: ${response.status}`);
      return response.arrayBuffer();
    },
    preview: artPreview,
    logger: createLogger("app/sound-player"),
    muted: !settings.get().sound,
    volumes: getVolumes(settings.get()),
  });
  const watcher = createSoundWatcher(data);
  /** Stop what sounds as long as it is told to. */
  const quiet = () => player.setLevels(Object.fromEntries(Object.keys(data.soundLoops).map((id) => [id, 0])));
  // Nobody hears the game in another tab, and no frame runs there to quieten it.
  win.document.addEventListener("visibilitychange", () => { if (win.document.hidden) quiet(); });
  for (const type of ["pointerdown", "keydown"]) win.addEventListener(type, player.unlock, true);

  return Object.freeze({
    handleEvents: player.handleEvents,
    /** Every frame. */
    update(snapshot, windowDepth) {
      const { events, levels } = watcher.observe(snapshot, windowDepth);
      player.handleEvents(events);
      player.setLevels(levels);
    },
    saved: (ok) => player.handleEvents([{ type: SOUND_EVENT.SAVED, context: { ok } }]),
    applySettings() {
      player.setMuted(!settings.get().sound);
      player.setVolumes(getVolumes(settings.get()));
    },
    quiet,
  });
}

function getVolumes({ volume, effects, ambience }) {
  return { master: volume / 100, effects: effects / 100, ambience: ambience / 100 };
}
