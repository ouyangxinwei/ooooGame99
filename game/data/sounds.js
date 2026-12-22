/**
 * @module data/sounds
 * Responsibility: every sound and when it is heard (0142). Pure data.
 * Owns state: none (static content).
 * Public API: SOUNDS, SOUND_CUES
 * Depends on: none
 *
 * SOUNDS: { id, tones } or { id, file, volume }. tones are played one after another by the browser itself:
 * { from, to, seconds, wave, volume }, pitch in Hz gliding from "from" to "to". They stand in until there
 * are recordings; to replace one, give the entry a file (path from game/) instead of tones and list its
 * source and licence in production/05-assets-and-tools. Nothing else changes.
 * SOUND_CUES: { event, when?, sound }: event is a rule event of rules/constants, when its context values that
 * must match. The first matching cue is used, so special cases come before general ones.
 */
export const SOUNDS = [
  { id: "sound.hit-enemy", tones: [{ from: 260, to: 90, seconds: 0.1, wave: "square", volume: 0.12 }] },
  { id: "sound.hit-player", tones: [{ from: 150, to: 55, seconds: 0.18, wave: "sawtooth", volume: 0.16 }] },
  // Stone and roots taking a blow: high and dry, unlike a hit.
  { id: "sound.blocked", tones: [{ from: 900, to: 620, seconds: 0.05, wave: "triangle", volume: 0.14 }, { from: 320, to: 300, seconds: 0.06, wave: "square", volume: 0.05 }] },
  { id: "sound.rumble", tones: [{ from: 70, to: 45, seconds: 0.6, wave: "sawtooth", volume: 0.16 }] },
  { id: "sound.skill", tones: [{ from: 180, to: 420, seconds: 0.14, wave: "triangle", volume: 0.2 }] },
  { id: "sound.heal", tones: [{ from: 440, to: 440, seconds: 0.08, wave: "sine", volume: 0.18 }, { from: 660, to: 660, seconds: 0.12, wave: "sine", volume: 0.18 }] },
  { id: "sound.gain", tones: [{ from: 520, to: 520, seconds: 0.07, wave: "triangle", volume: 0.16 }, { from: 780, to: 780, seconds: 0.12, wave: "triangle", volume: 0.16 }] },
  { id: "sound.level-up", tones: [{ from: 440, to: 440, seconds: 0.1, wave: "triangle", volume: 0.18 }, { from: 554, to: 554, seconds: 0.1, wave: "triangle", volume: 0.18 }, { from: 660, to: 660, seconds: 0.2, wave: "triangle", volume: 0.18 }] },
  { id: "sound.fail", tones: [{ from: 220, to: 110, seconds: 0.5, wave: "triangle", volume: 0.2 }] },
  { id: "sound.mechanism", tones: [{ from: 90, to: 60, seconds: 0.35, wave: "square", volume: 0.12 }] },
  // Soft and rising, unlike any answer to an operation.
  { id: "sound.perceive", tones: [{ from: 392, to: 523, seconds: 0.35, wave: "sine", volume: 0.1 }, { from: 523, to: 494, seconds: 0.5, wave: "sine", volume: 0.07 }] },
  { id: "sound.equip", tones: [{ from: 330, to: 300, seconds: 0.05, wave: "square", volume: 0.08 }] },
];

export const SOUND_CUES = [
  { event: "combat.hit", when: { target: "player" }, sound: "sound.hit-player" },
  { event: "combat.hit", sound: "sound.hit-enemy" },
  { event: "combat.blocked", sound: "sound.blocked" },
  { event: "encounter.stage.changed", sound: "sound.rumble" },
  { event: "encounter.failed", sound: "sound.fail" },
  { event: "skill.started", sound: "sound.skill" },
  { event: "item.used", sound: "sound.heal" },
  { event: "level.up", sound: "sound.level-up" },
  { event: "item.gained", sound: "sound.gain" },
  { event: "trade.done", sound: "sound.gain" },
  { event: "perception.used", sound: "sound.perceive" },
  { event: "equipment.changed", sound: "sound.equip" },
  { event: "event.completed", when: { targetKind: "mechanism" }, sound: "sound.mechanism" },
];
