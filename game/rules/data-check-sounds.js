/**
 * @module rules/data-check-sounds
 * Responsibility: consistency checks for data/sounds (0142).
 * Owns state: none.
 * Public API: checkSoundData(data) -> string[] problems
 * Depends on: core/sound-event, rules/constants
 */
import { SOUND_EVENT } from "../core/sound-event.js";
import { RULE_EVENT } from "./constants.js";

const WAVES = new Set(["sine", "square", "sawtooth", "triangle", "noise"]);
const EVENTS = new Set([...Object.values(RULE_EVENT), ...Object.values(SOUND_EVENT)]);

/** @param {object} data Assembled game data. @returns {string[]} */
export function checkSoundData(data) {
  const problems = [];
  for (const sound of Object.values(data.sounds ?? {})) {
    const where = `sound ${sound.id}`;
    if (sound.file !== undefined) {
      if (typeof sound.file !== "string" || !(sound.volume > 0 && sound.volume <= 1)) problems.push(`${where}: needs a file path and a volume up to 1`);
      if (sound.tones !== undefined) problems.push(`${where}: has both a file and tones`);
      continue;
    }
    const ok = sound.tones?.length > 0 && sound.tones.every((t) => t.from > 0 && t.to > 0 && t.seconds > 0 && t.volume > 0 && t.volume <= 1 && (t.at === undefined || t.at >= 0) && WAVES.has(t.wave));
    if (!ok) problems.push(`${where}: needs a file, or tones with positive numbers and a known wave`);
  }
  for (const loop of Object.values(data.soundLoops ?? {})) {
    const source = typeof loop.file === "string" || loop.pitch > 0;
    if (!source || !(loop.volume > 0 && loop.volume <= 1) || !(loop.range > 0)) problems.push(`sound loop ${loop.id}: needs a file or a pitch, a volume up to 1 and a range`);
  }
  for (const cue of data.soundCues ?? []) {
    if (!EVENTS.has(cue.event)) problems.push(`sound cue ${cue.event}: unknown event`);
    if (!Object.hasOwn(data.sounds ?? {}, cue.sound)) problems.push(`sound cue ${cue.event}: sound ${cue.sound} is missing`);
  }
  return problems;
}
