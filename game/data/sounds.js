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
 * recording: { file, volume } next to tones: still to be made; heard only with ?art=1 and once the file is there.
 * SOUND_LOOPS: { id, volume } with where it is heard and what it is made of. They belong to the ambience,
 * everything else to the effects.
 *   where: range (within that distance of running water, louder closer by) or areas (area id -> 0 to 1).
 *   whenFlag: with areas, only once this flag of the story is set.
 *   made of: file, or pitch (a rush of air or water around it), or chirps (insects): { pitch, rate, count, every },
 *   count short notes, rate of them a second, again after every seconds; fade: each note is that much of the one
 *   before (an echo), instead of all alike.
 *   swell: { seconds, depth } lets it rise and fall by itself, by depth (below 1) of its volume.
 * SOUND_CUES: { event, when?, sound }: event is a rule event of rules/constants or one of core/sound-event, when its context values that
 * must match. The first matching cue is used, so special cases come before general ones.
 */
export const SOUNDS = [
  { id: "sound.hit-enemy", recording: { file: "asset/audio/effects/hit-enemy.mp3", volume: 0.6 }, tones: [{ from: 260, to: 90, seconds: 0.1, wave: "square", volume: 0.12 }] },
  { id: "sound.hit-player", recording: { file: "asset/audio/effects/hit-player.mp3", volume: 0.7 }, tones: [{ from: 150, to: 55, seconds: 0.18, wave: "sawtooth", volume: 0.16 }] },
  // Stone and roots taking a blow: high and dry, unlike a hit.
  { id: "sound.blocked", recording: { file: "asset/audio/effects/blocked.mp3", volume: 0.6 }, tones: [{ from: 900, to: 620, seconds: 0.05, wave: "triangle", volume: 0.14 }, { from: 320, to: 300, seconds: 0.06, wave: "square", volume: 0.05 }] },
  { id: "sound.rumble", recording: { file: "asset/audio/effects/rumble.mp3", volume: 0.7 }, tones: [{ from: 70, to: 45, seconds: 0.6, wave: "sawtooth", volume: 0.16 }] },
  { id: "sound.skill", recording: { file: "asset/audio/effects/skill.mp3", volume: 0.6 }, tones: [{ from: 180, to: 420, seconds: 0.14, wave: "triangle", volume: 0.2 }] },
  { id: "sound.heal", recording: { file: "asset/audio/effects/heal.mp3", volume: 0.5 }, tones: [{ from: 440, to: 440, seconds: 0.08, wave: "sine", volume: 0.18 }, { from: 660, to: 660, seconds: 0.12, wave: "sine", volume: 0.18 }] },
  { id: "sound.gain", recording: { file: "asset/audio/effects/gain.mp3", volume: 0.5 }, tones: [{ from: 520, to: 520, seconds: 0.07, wave: "triangle", volume: 0.16 }, { from: 780, to: 780, seconds: 0.12, wave: "triangle", volume: 0.16 }] },
  { id: "sound.level-up", recording: { file: "asset/audio/effects/level-up.mp3", volume: 0.5 }, tones: [{ from: 440, to: 440, seconds: 0.1, wave: "triangle", volume: 0.18 }, { from: 554, to: 554, seconds: 0.1, wave: "triangle", volume: 0.18 }, { from: 660, to: 660, seconds: 0.2, wave: "triangle", volume: 0.18 }] },
  { id: "sound.fail", recording: { file: "asset/audio/effects/fail.mp3", volume: 0.6 }, tones: [{ from: 220, to: 110, seconds: 0.5, wave: "triangle", volume: 0.2 }] },
  { id: "sound.mechanism", recording: { file: "asset/audio/effects/mechanism.mp3", volume: 0.6 }, tones: [{ from: 90, to: 60, seconds: 0.35, wave: "square", volume: 0.12 }] },
  // Soft and rising, unlike any answer to an operation.
  { id: "sound.perceive", recording: { file: "asset/audio/effects/perceive.mp3", volume: 0.4 }, tones: [{ from: 392, to: 523, seconds: 0.35, wave: "sine", volume: 0.1 }, { from: 523, to: 494, seconds: 0.5, wave: "sine", volume: 0.07 }] },
  { id: "sound.equip", recording: { file: "asset/audio/effects/equip.mp3", volume: 0.5 }, tones: [{ from: 330, to: 300, seconds: 0.05, wave: "square", volume: 0.08 }] },
  // 0173. The rush of the arm before it lands; short, so quick blows do not pile up.
  { id: "sound.swing", recording: { file: "asset/audio/effects/swing.mp3", volume: 0.5 }, tones: [{ from: 700, to: 1900, seconds: 0.09, wave: "noise", volume: 0.34 }] },
  // An enemy draws back: rising, unlike every blow. The red circle always tells the same.
  { id: "sound.warning", recording: { file: "asset/audio/effects/warning.mp3", volume: 0.6 }, tones: [{ from: 130, to: 210, seconds: 0.16, wave: "sawtooth", volume: 0.11 }, { from: 210, to: 260, seconds: 0.12, wave: "sawtooth", volume: 0.1 }] },
  { id: "sound.step-earth", recording: { file: "asset/audio/effects/step-earth.mp3", volume: 0.3 }, tones: [{ from: 420, to: 240, seconds: 0.06, wave: "noise", volume: 0.2 }] },
  { id: "sound.step-stone", recording: { file: "asset/audio/effects/step-stone.mp3", volume: 0.3 }, tones: [{ from: 1500, to: 900, seconds: 0.045, wave: "noise", volume: 0.15 }] },
  { id: "sound.window-open", recording: { file: "asset/audio/effects/window-open.mp3", volume: 0.3 }, tones: [{ from: 420, to: 480, seconds: 0.05, wave: "sine", volume: 0.09 }] },
  { id: "sound.window-close", recording: { file: "asset/audio/effects/window-close.mp3", volume: 0.3 }, tones: [{ from: 400, to: 320, seconds: 0.06, wave: "sine", volume: 0.09 }] },
  { id: "sound.saved", recording: { file: "asset/audio/effects/saved.mp3", volume: 0.35 }, tones: [{ from: 587, to: 587, seconds: 0.07, wave: "sine", volume: 0.07 }, { from: 698, to: 698, seconds: 0.12, wave: "sine", volume: 0.07 }] },
  { id: "sound.refused", recording: { file: "asset/audio/effects/refused.mp3", volume: 0.5 }, tones: [{ from: 200, to: 170, seconds: 0.16, wave: "triangle", volume: 0.14 }] },
  { id: "sound.objective", recording: { file: "asset/audio/effects/objective.mp3", volume: 0.4 }, tones: [{ from: 494, to: 494, seconds: 0.1, wave: "sine", volume: 0.1 }, { from: 740, to: 740, seconds: 0.2, wave: "sine", volume: 0.09 }] },
  // The guide work of the player: the device moves, then the water takes its new way.
  { id: "sound.water-turned", recording: { file: "asset/audio/effects/water-turned.mp3", volume: 0.6 }, tones: [{ from: 90, to: 60, seconds: 0.35, wave: "square", volume: 0.12 }, { from: 380, to: 900, seconds: 1.5, wave: "noise", volume: 0.16, at: 0.3 }] },
  // 0182: water let loose in a fight, short and strong.
  { id: "sound.flood", recording: { file: "asset/audio/effects/flood.mp3", volume: 0.7 }, tones: [{ from: 900, to: 320, seconds: 0.8, wave: "noise", volume: 0.24 }] },
  // The ring of the node turns, water runs again, and the place answers. Calm: no charge, no burst.
  {
    id: "sound.node-restored",
    recording: { file: "asset/audio/effects/node-restored.mp3", volume: 0.7 },
    tones: [
      { from: 80, to: 64, seconds: 0.8, wave: "triangle", volume: 0.2 },
      { from: 300, to: 800, seconds: 2.4, wave: "noise", volume: 0.18, at: 0.6 },
      { from: 262, to: 262, seconds: 1.4, wave: "sine", volume: 0.1, at: 0.9 },
      { from: 392, to: 392, seconds: 1.4, wave: "sine", volume: 0.09, at: 1.3 },
      { from: 523, to: 523, seconds: 2, wave: "sine", volume: 0.08, at: 1.7 },
    ],
  },
  // 0210: the sounds of chapters 2 and 3.
  // A machine set going by people, not a node: teeth that catch faster and faster, then a low even run and the water after it.
  {
    id: "sound.station-start",
    recording: { file: "asset/audio/effects/station-start.mp3", volume: 0.7 },
    tones: [
      { from: 140, to: 95, seconds: 0.09, wave: "square", volume: 0.12, at: 0 },
      { from: 140, to: 95, seconds: 0.09, wave: "square", volume: 0.12, at: 0.5 },
      { from: 140, to: 95, seconds: 0.09, wave: "square", volume: 0.12, at: 0.9 },
      { from: 140, to: 95, seconds: 0.09, wave: "square", volume: 0.12, at: 1.2 },
      { from: 140, to: 95, seconds: 0.09, wave: "square", volume: 0.12, at: 1.43 },
      { from: 140, to: 95, seconds: 0.09, wave: "square", volume: 0.12, at: 1.6 },
      { from: 82, to: 98, seconds: 2.6, wave: "triangle", volume: 0.15, at: 0.5 },
      { from: 98, to: 98, seconds: 1.6, wave: "triangle", volume: 0.1, at: 2.6 },
      { from: 260, to: 560, seconds: 2.4, wave: "noise", volume: 0.16, at: 1.6 },
    ],
  },
  // Something heavy of stone and iron: three teeth of a winch, the slab drags, and sets down.
  {
    id: "sound.heavy-gate",
    recording: { file: "asset/audio/effects/heavy-gate.mp3", volume: 0.7 },
    tones: [
      { from: 420, to: 260, seconds: 0.06, wave: "square", volume: 0.07, at: 0 },
      { from: 420, to: 260, seconds: 0.06, wave: "square", volume: 0.07, at: 0.22 },
      { from: 420, to: 260, seconds: 0.06, wave: "square", volume: 0.07, at: 0.44 },
      { from: 150, to: 110, seconds: 1.1, wave: "noise", volume: 0.34, at: 0.3 },
      { from: 110, to: 62, seconds: 0.35, wave: "triangle", volume: 0.24, at: 1.35 },
    ],
  },
  // Three knocks on a pipe without water: dull, no ring.
  {
    id: "sound.pipe-knock",
    recording: { file: "asset/audio/effects/pipe-knock.mp3", volume: 0.7 },
    tones: [
      { from: 190, to: 120, seconds: 0.16, wave: "triangle", volume: 0.26, at: 0 },
      { from: 700, to: 300, seconds: 0.05, wave: "noise", volume: 0.2, at: 0 },
      { from: 190, to: 120, seconds: 0.16, wave: "triangle", volume: 0.26, at: 0.55 },
      { from: 700, to: 300, seconds: 0.05, wave: "noise", volume: 0.2, at: 0.55 },
      { from: 190, to: 120, seconds: 0.16, wave: "triangle", volume: 0.26, at: 1.1 },
      { from: 700, to: 300, seconds: 0.05, wave: "noise", volume: 0.2, at: 1.1 },
    ],
  },
  // A small node turns again: like the first node, but lighter and shorter.
  {
    id: "sound.small-node",
    recording: { file: "asset/audio/effects/small-node.mp3", volume: 0.6 },
    tones: [
      { from: 120, to: 96, seconds: 0.5, wave: "triangle", volume: 0.18, at: 0 },
      { from: 420, to: 900, seconds: 1.6, wave: "noise", volume: 0.13, at: 0.4 },
      { from: 330, to: 330, seconds: 1.1, wave: "sine", volume: 0.09, at: 0.7 },
      { from: 494, to: 494, seconds: 1.4, wave: "sine", volume: 0.08, at: 1.1 },
    ],
  },
  // The second node can turn, but too little water comes: it starts, stops, starts once more. No answering notes.
  {
    id: "sound.weak-node",
    recording: { file: "asset/audio/effects/weak-node.mp3", volume: 0.6 },
    tones: [
      { from: 110, to: 88, seconds: 0.45, wave: "triangle", volume: 0.18, at: 0 },
      { from: 380, to: 560, seconds: 0.5, wave: "noise", volume: 0.13, at: 0.35 },
      { from: 104, to: 86, seconds: 0.35, wave: "triangle", volume: 0.14, at: 1.3 },
      { from: 380, to: 480, seconds: 0.4, wave: "noise", volume: 0.09, at: 1.55 },
    ],
  },
  // One side moves, then the other, and both come to rest together. Never a charge or a burst.
  {
    id: "sound.link-joined",
    recording: { file: "asset/audio/effects/link-joined.mp3", volume: 0.6 },
    tones: [
      { from: 340, to: 620, seconds: 1.1, wave: "noise", volume: 0.13, at: 0 },
      { from: 294, to: 294, seconds: 1.6, wave: "sine", volume: 0.08, at: 0.3 },
      { from: 480, to: 860, seconds: 1.1, wave: "noise", volume: 0.13, at: 1.2 },
      { from: 440, to: 440, seconds: 1.6, wave: "sine", volume: 0.08, at: 1.5 },
      { from: 294, to: 294, seconds: 1.8, wave: "sine", volume: 0.06, at: 2.7 },
      { from: 440, to: 440, seconds: 1.8, wave: "sine", volume: 0.05, at: 2.7 },
    ],
  },
  // The stone turned, the water between the two sides dies down.
  {
    id: "sound.link-paused",
    recording: { file: "asset/audio/effects/link-paused.mp3", volume: 0.55 },
    tones: [
      { from: 110, to: 84, seconds: 0.3, wave: "triangle", volume: 0.16, at: 0 },
      { from: 620, to: 240, seconds: 0.9, wave: "noise", volume: 0.12, at: 0.2 },
    ],
  },
  // And moves again.
  {
    id: "sound.link-resumed",
    recording: { file: "asset/audio/effects/link-resumed.mp3", volume: 0.55 },
    tones: [
      { from: 84, to: 110, seconds: 0.3, wave: "triangle", volume: 0.16, at: 0 },
      { from: 300, to: 680, seconds: 0.9, wave: "noise", volume: 0.12, at: 0.2 },
    ],
  },
];

export const SOUND_LOOPS = [
  { id: "sound.water-near", pitch: 620, volume: 0.09, range: 230 },
  // 0179. Quieter than water and every effect. None at the node: its stillness ends with the water.
  { id: "sound.wind", pitch: 420, volume: 0.05, swell: { seconds: 11, depth: 0.6 }, areas: { "CH01-A01": 0.6, "CH01-A02": 0.8, "CH01-A03": 1, "CH01-A04": 0.4, "CH01-A06": 0.6, "CH02-A01": 0.8, "CH02-A02": 1, "CH02-A03": 0.7, "CH02-A04": 0.5, "CH02-A05": 0.3, "CH03-A03": 0.8, "CH03-A04": 0.5, "CH03-A07": 0.7, "CH04-A06": 0.6, "CH04-A07": 0.6 } },
  // Two of them, never quite together.
  {
    id: "sound.insects",
    // A pure tone: at the same number much louder than the wind.
    volume: 0.005,
    chirps: [{ pitch: 4300, rate: 24, count: 5, every: 1.9 }, { pitch: 3800, rate: 30, count: 9, every: 3.1 }],
    areas: { "CH01-A02": 1, "CH01-A03": 0.7, "CH02-A01": 0.6 },
  },
  // 0210. Air between the walls of the old city, lower and slower than the wind outside.
  { id: "sound.city-air", pitch: 230, volume: 0.05, swell: { seconds: 15, depth: 0.5 }, areas: { "CH02-A03": 0.5, "CH02-A04": 1, "CH02-A05": 0.7 } },
  // The low run of the station, only from the moment it works.
  { id: "sound.station-run", pitch: 95, volume: 0.16, swell: { seconds: 3, depth: 0.25 }, whenFlag: "ch02_station_running", areas: { "CH02-A05": 1 } },
  // Below the ground: the still air of large halls.
  { id: "sound.deep-air", pitch: 130, volume: 0.07, swell: { seconds: 19, depth: 0.4 }, areas: { "CH02-A06": 0.7, "CH02-A07": 0.8, "CH02-A08": 1, "CH03-A01": 1, "CH03-A02": 0.7, "CH03-A05": 1, "CH03-A06": 0.8, "CH04-A01": 1, "CH04-A02": 0.6, "CH04-A03": 0.8, "CH04-A04": 1, "CH04-A05": 1 } },
  // Water somewhere else in the network. Not in the records: behind the gate nothing moves.
  { id: "sound.far-water", pitch: 340, volume: 0.03, swell: { seconds: 8, depth: 0.5 }, areas: { "CH02-A06": 0.6, "CH02-A08": 0.6, "CH03-A01": 1, "CH03-A02": 0.7, "CH03-A06": 0.8, "CH04-A01": 1, "CH04-A02": 0.5, "CH04-A03": 1, "CH04-A04": 0.6, "CH04-A06": 1 } },
  // Drops, each with its echo growing fainter.
  {
    id: "sound.drips",
    volume: 0.012,
    chirps: [{ pitch: 1150, rate: 7, count: 4, every: 5.3, fade: 0.4 }, { pitch: 860, rate: 6, count: 4, every: 8.7, fade: 0.4 }],
    areas: { "CH02-A06": 0.7, "CH02-A07": 1, "CH03-A01": 1, "CH03-A02": 0.6, "CH03-A05": 0.8, "CH03-A06": 0.7 },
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
  // 0210: the shaft, the station, the gate behind the chamber and the way into the depth of chapter 2.
  { event: "event.completed", when: { eventId: "CH02-E009" }, sound: "sound.station-start" },
  { event: "event.completed", when: { eventId: "CH02-E011" }, sound: "sound.heavy-gate" },
  { event: "event.completed", when: { eventId: "CH02-E014" }, sound: "sound.heavy-gate" },
  { event: "event.completed", when: { eventId: "CH02-E017" }, sound: "sound.heavy-gate" },
  // Chapter 3: the two nodes, the link between them, the pipe of the commission and the door to the core.
  { event: "flag.set", when: { flagId: "ch03_node_one_stable" }, sound: "sound.small-node" },
  { event: "flag.set", when: { flagId: "ch03_node_two_open" }, sound: "sound.weak-node" },
  { event: "flag.set", when: { flagId: "ch03_linked" }, sound: "sound.link-joined" },
  { event: "puzzle.moved", when: { puzzleId: "puzzle.ch03-link", to: 1 }, sound: "sound.link-paused" },
  { event: "puzzle.moved", when: { puzzleId: "puzzle.ch03-link", to: 0 }, sound: "sound.link-resumed" },
  // As one knocks, not when the text about it is closed; looking again is a "review".
  { event: "event.started", when: { eventId: "CH03-E029", cause: "interact" }, sound: "sound.pipe-knock" },
  { event: "event.completed", when: { eventId: "CH03-E027" }, sound: "sound.heavy-gate" },
  // Chapter 4: the lock of the works.
  { event: "flag.set", when: { flagId: "ch04_safety_lock_open" }, sound: "sound.heavy-gate" },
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
