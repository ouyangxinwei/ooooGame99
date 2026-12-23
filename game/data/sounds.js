/**
 * @module data/sounds
 * Responsibility: every sound and when it is heard (0142). Pure data.
 * Owns state: none (static content).
 * Public API: SOUNDS, SOUND_CUES, SOUND_LOOPS
 * Depends on: none
 *
 * SOUNDS: { id, tones } or { id, file, volume }. tones are played one after another by the browser itself:
 * { from, to, seconds, wave, volume, at? }, pitch in Hz gliding from "from" to "to"; wave "noise" is a rush of
 * air or water around that pitch; at: when it starts, instead of after the one before. They stand in until there
 * are recordings; to replace one, give the entry a file (path from game/) instead of tones and list its
 * source and licence in production/05-assets-and-tools. Nothing else changes.
 * SOUND_LOOPS: { id, volume } with where it is heard and what it is made of. They belong to the ambience,
 * everything else to the effects.
 *   where: range (within that distance of running water, louder closer by) or areas (area id -> 0 to 1).
 *   made of: file, or pitch (a rush of air or water around it), or chirps (insects): { pitch, rate, count, every },
 *   count short notes, rate of them a second, again after every seconds.
 *   swell: { seconds, depth } lets it rise and fall by itself, by depth (below 1) of its volume.
 * SOUND_CUES: { event, when?, sound }: event is a rule event of rules/constants or one of core/sound-event, when its context values that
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
  // 0173. The rush of the arm before it lands; short, so quick blows do not pile up.
  { id: "sound.swing", tones: [{ from: 700, to: 1900, seconds: 0.09, wave: "noise", volume: 0.34 }] },
  // An enemy draws back: rising, unlike every blow. The red circle always tells the same.
  { id: "sound.warning", tones: [{ from: 130, to: 210, seconds: 0.16, wave: "sawtooth", volume: 0.11 }, { from: 210, to: 260, seconds: 0.12, wave: "sawtooth", volume: 0.1 }] },
  { id: "sound.step-earth", tones: [{ from: 420, to: 240, seconds: 0.06, wave: "noise", volume: 0.2 }] },
  { id: "sound.step-stone", tones: [{ from: 1500, to: 900, seconds: 0.045, wave: "noise", volume: 0.15 }] },
  { id: "sound.window-open", tones: [{ from: 420, to: 480, seconds: 0.05, wave: "sine", volume: 0.09 }] },
  { id: "sound.window-close", tones: [{ from: 400, to: 320, seconds: 0.06, wave: "sine", volume: 0.09 }] },
  { id: "sound.saved", tones: [{ from: 587, to: 587, seconds: 0.07, wave: "sine", volume: 0.07 }, { from: 698, to: 698, seconds: 0.12, wave: "sine", volume: 0.07 }] },
  { id: "sound.refused", tones: [{ from: 200, to: 170, seconds: 0.16, wave: "triangle", volume: 0.14 }] },
  { id: "sound.objective", tones: [{ from: 494, to: 494, seconds: 0.1, wave: "sine", volume: 0.1 }, { from: 740, to: 740, seconds: 0.2, wave: "sine", volume: 0.09 }] },
  // The guide work of the player: the device moves, then the water takes its new way.
  { id: "sound.water-turned", tones: [{ from: 90, to: 60, seconds: 0.35, wave: "square", volume: 0.12 }, { from: 380, to: 900, seconds: 1.5, wave: "noise", volume: 0.16, at: 0.3 }] },
  // 0182: water let loose in a fight, short and strong.
  { id: "sound.flood", tones: [{ from: 900, to: 320, seconds: 0.8, wave: "noise", volume: 0.24 }] },
  // The ring of the node turns, water runs again, and the place answers. Calm: no charge, no burst.
  {
    id: "sound.node-restored",
    tones: [
      { from: 80, to: 64, seconds: 0.8, wave: "triangle", volume: 0.2 },
      { from: 300, to: 800, seconds: 2.4, wave: "noise", volume: 0.18, at: 0.6 },
      { from: 262, to: 262, seconds: 1.4, wave: "sine", volume: 0.1, at: 0.9 },
      { from: 392, to: 392, seconds: 1.4, wave: "sine", volume: 0.09, at: 1.3 },
      { from: 523, to: 523, seconds: 2, wave: "sine", volume: 0.08, at: 1.7 },
    ],
  },
];

export const SOUND_LOOPS = [
  { id: "sound.water-near", pitch: 620, volume: 0.09, range: 230 },
  // 0179. Quieter than water and every effect. None at the node: its stillness ends with the water.
  { id: "sound.wind", pitch: 420, volume: 0.05, swell: { seconds: 11, depth: 0.6 }, areas: { "CH01-A01": 0.6, "CH01-A02": 0.8, "CH01-A03": 1, "CH01-A04": 0.4, "CH01-A06": 0.6, "CH02-A01": 0.8, "CH02-A02": 1, "CH02-A03": 0.7, "CH02-A04": 0.5, "CH02-A05": 0.3, "CH03-A03": 0.8, "CH03-A04": 0.5, "CH03-A07": 0.7 } },
  // Two of them, never quite together.
  {
    id: "sound.insects",
    // A pure tone: at the same number much louder than the wind.
    volume: 0.005,
    chirps: [{ pitch: 4300, rate: 24, count: 5, every: 1.9 }, { pitch: 3800, rate: 30, count: 9, every: 3.1 }],
    areas: { "CH01-A02": 1, "CH01-A03": 0.7, "CH02-A01": 0.6 },
  },
];

export const SOUND_CUES = [
  { event: "combat.hit", when: { target: "player" }, sound: "sound.hit-player" },
  { event: "combat.hit", sound: "sound.hit-enemy" },
  { event: "combat.blocked", sound: "sound.blocked" },
  { event: "encounter.stage.changed", sound: "sound.rumble" },
  { event: "encounter.form.changed", sound: "sound.rumble" },
  { event: "encounter.failed", sound: "sound.fail" },
  { event: "skill.started", sound: "sound.skill" },
  { event: "item.used", sound: "sound.heal" },
  { event: "level.up", sound: "sound.level-up" },
  { event: "item.gained", sound: "sound.gain" },
  { event: "trade.done", sound: "sound.gain" },
  { event: "perception.used", sound: "sound.perceive" },
  { event: "equipment.changed", sound: "sound.equip" },
  { event: "weapon.upgraded", sound: "sound.equip" },
  { event: "skill.learned", sound: "sound.equip" },
  { event: "skill.rejected", sound: "sound.refused" },
  { event: "attack.started", sound: "sound.swing" },
  { event: "combat.enemy.phase.changed", when: { to: "windup" }, sound: "sound.warning" },
  { event: "player.step", when: { ground: "stone" }, sound: "sound.step-stone" },
  { event: "player.step", sound: "sound.step-earth" },
  { event: "window.opened", sound: "sound.window-open" },
  { event: "window.closed", sound: "sound.window-close" },
  { event: "save.written", when: { ok: true }, sound: "sound.saved" },
  { event: "save.written", sound: "sound.refused" },
  { event: "objective.changed", sound: "sound.objective" },
  { event: "event.completed", when: { eventId: "CH01-E006" }, sound: "sound.water-turned" },
  { event: "event.completed", when: { eventId: "CH01-E007" }, sound: "sound.node-restored" },
  // The station of chapter 2 starts (0189): the same sound until it has one of its own.
  { event: "event.completed", when: { eventId: "CH02-E009" }, sound: "sound.node-restored" },
  // The small node of chapter 3 (0197), the same way.
  { event: "flag.set", when: { flagId: "ch03_node_one_stable" }, sound: "sound.node-restored" },
  { event: "flag.set", when: { flagId: "ch03_node_two_open" }, sound: "sound.node-restored" },
  { event: "flag.set", when: { flagId: "ch03_linked" }, sound: "sound.node-restored" },
  { event: "flag.set", when: { flagId: "ch03_pipe_open" }, sound: "sound.water-turned" },
  { event: "event.completed", when: { cause: "puzzle_solved" }, sound: "sound.water-turned" },
  { event: "device.used", sound: "sound.mechanism" },
  { event: "device.flowing", sound: "sound.flood" },
  { event: "device.rejected", sound: "sound.refused" },
  { event: "puzzle.moved", sound: "sound.mechanism" },
  { event: "puzzle.reset", sound: "sound.mechanism" },
  { event: "puzzle.rejected", sound: "sound.refused" },
  { event: "event.completed", when: { targetKind: "mechanism" }, sound: "sound.mechanism" },
];
