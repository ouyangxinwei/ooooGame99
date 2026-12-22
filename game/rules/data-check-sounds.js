/**
 * @module rules/data-check-sounds
 * Responsibility: consistency checks for data/sounds (0142).
 * Owns state: none.
 * Public API: checkSoundData(data) -> string[] problems
 * Depends on: rules/constants
 */
import { RULE_EVENT } from "./constants.js";

const WAVES = new Set(["sine", "square", "sawtooth", "triangle"]);
const EVENTS = new Set(Object.values(RULE_EVENT));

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
    const ok = sound.tones?.length > 0 && sound.tones.every((t) => t.from > 0 && t.to > 0 && t.seconds > 0 && t.volume > 0 && t.volume <= 1 && WAVES.has(t.wave));
    if (!ok) problems.push(`${where}: needs a file, or tones with positive numbers and a known wave`);
  }
  for (const cue of data.soundCues ?? []) {
    if (!EVENTS.has(cue.event)) problems.push(`sound cue ${cue.event}: unknown rule event`);
    if (!Object.hasOwn(data.sounds ?? {}, cue.sound)) problems.push(`sound cue ${cue.event}: sound ${cue.sound} is missing`);
  }
  return problems;
}
