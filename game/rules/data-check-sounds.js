/**
 * @module rules/data-check-sounds
 * Responsibility: consistency checks for data/sounds (0142).
 * Owns state: none.
 * Public API: checkSoundData(data) -> string[] problems
 * Depends on: core/sound-event, rules/constants
 */
import { SOUND_EVENT } from "../core/sound-event.js";
import { RULE_EVENT } from "./constants.js";

// Above it an insect would be out of tune on a sound card of 44100 Hz, and few people hear it.
const HIGHEST_PITCH = 16000;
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
    const { recording } = sound;
    if (recording !== undefined && !(typeof recording.file === "string" && recording.volume > 0 && recording.volume <= 1)) problems.push(`${where}: a recording needs a file path and a volume up to 1`);
    const ok = sound.tones?.length > 0 && sound.tones.every((t) => t.from > 0 && t.to > 0 && t.seconds > 0 && t.volume > 0 && t.volume <= 1 && (t.at === undefined || t.at >= 0) && WAVES.has(t.wave));
    if (!ok) problems.push(`${where}: needs a file, or tones with positive numbers and a known wave`);
  }
  for (const loop of Object.values(data.soundLoops ?? {})) {
    const where = `sound loop ${loop.id}`;
    const chirps = Array.isArray(loop.chirps) && loop.chirps.length > 0 && loop.chirps.every((c) => c.pitch > 0 && c.pitch <= HIGHEST_PITCH && Number.isInteger(c.count) && c.rate > 0 && c.count > 0 && c.every > c.count / c.rate && (c.fade === undefined || (c.fade > 0 && c.fade < 1)));
    const sources = ["file", "pitch", "chirps"].filter((key) => loop[key] !== undefined).length;
    if (sources !== 1 || !(typeof loop.file === "string" || loop.pitch > 0 || chirps) || !(loop.volume > 0 && loop.volume <= 1)) problems.push(`${where}: needs a file, a pitch or chirps that end before they start again (a fade is below 1), and a volume up to 1`);
    if (loop.areas && Object.keys(loop.areas).length === 0) problems.push(`${where}: is heard in no area`);
    if ((loop.areas === undefined) === (loop.range === undefined) || (loop.range !== undefined && !(loop.range > 0))) problems.push(`${where}: needs a range or areas`);
    if (loop.whenFlag !== undefined && (!loop.areas || !Object.hasOwn(data.flags ?? {}, loop.whenFlag))) problems.push(`${where}: whenFlag needs areas and a known flag`);
    for (const [areaId, level] of Object.entries(loop.areas ?? {})) {
      if (!Object.hasOwn(data.areas ?? {}, areaId) || !(level > 0 && level <= 1)) problems.push(`${where}: area ${areaId} is unknown or its level is not above 0 and up to 1`);
    }
    if (loop.swell !== undefined && !(loop.pitch > 0 && loop.swell.seconds > 0 && loop.swell.depth > 0 && loop.swell.depth < 1)) problems.push(`${where}: a swell needs a pitch, seconds and a depth below 1`);
  }
  for (const cue of data.soundCues ?? []) {
    if (!EVENTS.has(cue.event)) problems.push(`sound cue ${cue.event}: unknown event`);
    if (!Object.hasOwn(data.sounds ?? {}, cue.sound)) problems.push(`sound cue ${cue.event}: sound ${cue.sound} is missing`);
  }
  return problems;
}
