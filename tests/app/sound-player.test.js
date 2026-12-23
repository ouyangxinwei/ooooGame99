import test from "node:test";
import assert from "node:assert/strict";
import { createSoundPlayer, findSounds } from "../../game/app/sound-player.js";
import { validateGameData } from "../../game/rules/data-check.js";
import { createRecordingLogger, loadGameData, withChanges } from "../fixtures/game-data.js";

const data = loadGameData();
const hit = (target) => ({ type: "combat.hit", context: { target } });

/** A stand-in AudioContext that counts what is started. */
function fakeContext() {
  const param = () => ({ value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime(value) { this.value = value; } });
  const node = (extra) => ({ connect: (next) => next, disconnect() { this.cut = true; }, ...extra });
  const audio = { currentTime: 0, sampleRate: 100, state: "running", destination: node(), tones: 0, files: [], gains: [], waves: [], starts: [],
    createGain: () => { const gain = node({ gain: param() }); audio.gains.push(gain); return gain; },
    createBuffer: (_channels, length) => ({ getChannelData: () => new Array(length).fill(0) }),
    createBiquadFilter: () => node({ frequency: param(), Q: param() }),
    createOscillator: () => { const wave = node({ frequency: param(), start: (at) => { audio.tones += 1; audio.starts.push(at); }, stop() {} }); audio.waves.push(wave); return wave; },
    createBufferSource: () => node({ start() { audio.files.push(this.buffer); }, stop() {} }),
    decodeAudioData: async (bytes) => `decoded ${bytes}`,
  };
  return audio;
}
function make(options = {}) {
  const audio = fakeContext();
  const logger = createRecordingLogger();
  return { audio, logger, player: createSoundPlayer({ data, createContext: () => audio, loadFile: async (file) => file, logger, ...options }) };
}

test("the first matching cue decides, and one step plays each sound once", () => {
  assert.deepEqual(findSounds([hit("player")], data.soundCues), ["sound.hit-player"]);
  assert.deepEqual(findSounds([hit("x"), hit("y")], data.soundCues), ["sound.hit-enemy"]);
  assert.deepEqual(findSounds([{ type: "area.entered", context: {} }], data.soundCues), []);
});

test("nothing is heard before the player's first press or while sound is off", () => {
  const { audio, player } = make();
  player.handleEvents([hit("x")]);
  assert.equal(audio.tones, 0);
  player.unlock();
  player.handleEvents([hit("x")]);
  assert.equal(audio.tones, 1);
  player.setMuted(true);
  player.handleEvents([hit("x")]);
  assert.equal(audio.tones, 1);
});

test("a sound is replaced by naming a file in the data", async () => {
  const changed = withChanges((c) => { c.sounds["sound.hit-enemy"] = { id: "sound.hit-enemy", file: "assets/hit.ogg", volume: 0.5 }; });
  assert.doesNotThrow(() => validateGameData(changed));
  const { audio, player } = make({ data: changed });
  player.unlock();
  player.handleEvents([hit("x")]);
  await new Promise((resolve) => setImmediate(resolve));
  assert.deepEqual(audio.files, ["decoded assets/hit.ogg"]);
  assert.equal(audio.tones, 0);
});

test("a browser without working sound logs once and never throws", () => {
  const { logger, player } = make({ createContext: () => { throw new Error("no audio"); } });
  player.unlock();
  player.unlock();
  player.handleEvents([hit("x")]);
  assert.equal(logger.entries.filter((e) => e.event === "sound.failed").length, 1);
});

test("wrong sound data is reported at startup", () => {
  for (const [change, message] of [
    [(c) => { c.soundCues.push({ event: "none", sound: "sound.gain" }); }, "unknown event"],
    [(c) => { c.soundCues.push({ event: "combat.hit", sound: "none" }); }, "sound none is missing"],
    [(c) => { c.soundLoops["sound.water-near"].range = 0; }, "sound loop sound.water-near"],
    [(c) => { c.soundLoops["sound.wind"].range = 5; }, "sound.wind: needs a range or areas"],
    [(c) => { c.soundLoops["sound.wind"].areas["CH09-A01"] = 1; }, "area CH09-A01 is unknown"],
    [(c) => { c.soundLoops["sound.wind"].swell.depth = 1; }, "a depth below 1"],
    [(c) => { c.soundLoops["sound.insects"].chirps[0].every = 0.1; }, "end before they start again"],
    [(c) => { c.soundLoops["sound.insects"].chirps[0].count = 2.5; }, "end before they start again"],
    [(c) => { c.soundLoops["sound.insects"].chirps[0].pitch = 30000; }, "end before they start again"],
    [(c) => { c.soundLoops["sound.wind"].chirps = []; }, "sound.wind: needs a file, a pitch or chirps"],
    [(c) => { c.soundLoops["sound.wind"].areas = {}; }, "is heard in no area"],
    [(c) => { c.soundLoops["sound.drips"].chirps[0].fade = 1; }, "a fade is below 1"],
    [(c) => { c.soundLoops["sound.station-run"].whenFlag = "none"; }, "a known flag"],
    [(c) => { c.soundLoops["sound.water-near"].whenFlag = "ch02_station_running"; }, "whenFlag needs areas"],
    [(c) => { c.sounds["sound.station-start"].recording.volume = 2; }, "a recording needs a file path"],
    [(c) => { c.sounds["sound.gain"].tones[0].wave = "none"; }, "a known wave"],
  ]) assert.throws(() => validateGameData(withChanges(change)), (e) => e.context.problems.some((p) => p.includes(message)), message);
});

test("each volume works on its own part, and near water follows its level", () => {
  const { audio, player } = make({ volumes: { master: 0.8, effects: 0.5, ambience: 0.2 } });
  player.setLevels({ "sound.water-near": 1 });
  assert.equal(audio.gains.length, 0, "not before the first press");
  player.unlock();
  const [master, effects, ambience] = audio.gains.map(({ gain }) => gain);
  assert.deepEqual([master.value, effects.value, ambience.value], [0.8, 0.5, 0.2]);
  player.setLevels({ "sound.water-near": 0 });
  assert.equal(audio.files.length, 0, "nothing runs before water is near");
  player.setLevels({ "sound.water-near": 1 });
  player.setLevels({ "sound.water-near": 0.5 });
  assert.equal(audio.files.length, 1, "one loop, whatever its level");
  const loop = audio.gains[3].gain;
  const { volume } = data.soundLoops["sound.water-near"];
  assert.equal(loop.value, volume * 0.5);
  player.setMuted(true);
  player.setLevels({ "sound.water-near": 0.5 });
  assert.equal(loop.value, 0);
  player.setVolumes({ master: 1, effects: 1, ambience: 0 });
  assert.equal(ambience.value, 0);
});

test("the wind swells and each insect sings at its own pace, started once", () => {
  const { audio, player } = make();
  audio.sampleRate = 44100;
  const lengths = [];
  const drawn = [];
  audio.createBuffer = (_channels, length) => {
    const values = new Float32Array(length);
    lengths.push(length);
    drawn.push(values);
    return { getChannelData: () => values };
  };
  player.unlock();
  player.setLevels({ "sound.insects": 1 });
  player.setLevels({ "sound.insects": 0 });
  player.setLevels({ "sound.insects": 0.7 });
  const { chirps, volume } = data.soundLoops["sound.insects"];
  assert.deepEqual(lengths, chirps.map(({ every }) => Math.ceil(every * 44100)));
  assert.equal(audio.files.length, chirps.length);
  assert.equal(audio.gains.at(-1).gain.value, volume * 0.7);
  for (const [i, { count, rate }] of chirps.entries()) {
    const end = Math.floor((count / rate) * 44100);
    assert.ok(Math.max(...drawn[i].subarray(0, end)) > 0.9);
    assert.ok(drawn[i].subarray(end).every((value) => value === 0), "a rest until the next song");
  }
  player.setLevels({ "sound.wind": 1 });
  assert.equal(audio.tones, 1, "one slow wave moves the wind");
  const { seconds, depth } = data.soundLoops["sound.wind"].swell;
  assert.equal(audio.gains.at(-1).gain.value, depth);
  assert.equal(audio.waves[0].frequency.value, 1 / seconds);
});

test("a tone with a time of its own starts then, and noise needs no file", () => {
  const { audio, player } = make();
  player.unlock();
  player.handleEvents([{ type: "event.completed", context: { eventId: "CH01-E007", targetKind: "mechanism" } }]);
  assert.deepEqual(audio.starts, [0, 0.9, 1.3, 1.7]);
  assert.equal(audio.files.length, 1);
});

test("the special events have their own sound, other mechanisms the common one", () => {
  const done = (eventId) => findSounds([{ type: "event.completed", context: { eventId, targetKind: "mechanism" } }], data.soundCues);
  assert.deepEqual([done("CH01-E006"), done("CH01-E007"), done("CH01-E005")], [["sound.water-turned"], ["sound.node-restored"], ["sound.mechanism"]]);
  assert.ok(data.events["CH01-E006"] && data.events["CH01-E007"]);
});

test("the great moments of chapters 2 and 3 have sounds of their own", () => {
  const heard = (type, context) => findSounds([{ type, context }], data.soundCues).join();
  const done = (eventId, targetKind) => heard("event.completed", { eventId, targetKind });
  assert.deepEqual([done("CH02-E009", "npc"), done("CH02-E011", "mechanism"), done("CH02-E014", "mechanism"), done("CH02-E017", "observable"), done("CH03-E027", "observable")],
    ["sound.station-start", "sound.heavy-gate", "sound.heavy-gate", "sound.heavy-gate", "sound.heavy-gate"]);
  assert.equal(done("CH02-E026", "mechanism"), "sound.mechanism", "a small latch stays small");
  assert.deepEqual(["ch03_node_one_stable", "ch03_node_two_open", "ch03_linked"].map((flagId) => heard("flag.set", { flagId })),
    ["sound.small-node", "sound.weak-node", "sound.link-joined"]);
  const link = (to) => heard("puzzle.moved", { puzzleId: "puzzle.ch03-link", partId: "link", to });
  assert.deepEqual([link(1), link(0)], ["sound.link-paused", "sound.link-resumed"]);
  assert.equal(heard("puzzle.moved", { puzzleId: "puzzle.ch03-balance", to: 1 }), "sound.mechanism");
  // Not a check at startup: the trial places share the sounds but not the story.
  for (const { when = {} } of data.soundCues) {
    for (const [key, known] of [["eventId", data.events], ["flagId", data.flags], ["puzzleId", data.puzzles]]) assert.ok(when[key] === undefined || known[when[key]], when[key]);
  }
});

test("each echo of a drop is fainter than the one before", () => {
  const { audio, player } = make();
  audio.sampleRate = 44100;
  const drawn = [];
  audio.createBuffer = (_channels, length) => {
    drawn.push(new Float32Array(length));
    return { getChannelData: () => drawn.at(-1) };
  };
  player.unlock();
  player.setLevels({ "sound.drips": 1 });
  for (const [i, { rate, count, fade }] of data.soundLoops["sound.drips"].chirps.entries()) {
    const note = 44100 / rate;
    const peaks = Array.from({ length: count }, (_, n) => Math.max(...drawn[i].subarray(Math.ceil(n * note), Math.floor((n + 1) * note))));
    for (let n = 0; n < count; n += 1) assert.ok(Math.abs(peaks[n] - fade ** n) < 0.05, `${i} ${n} ${peaks[n]}`);
  }
});

test("a recording still to be made is heard only in the preview; until it is there, and only then, the tones stand in", async () => {
  const started = [{ type: "event.completed", context: { eventId: "CH02-E009" } }];
  const { recording, tones } = data.sounds["sound.station-start"];
  const play = async (options) => {
    const set = make(options);
    set.player.unlock();
    set.player.handleEvents(started);
    set.player.handleEvents(started);
    await new Promise((done) => setTimeout(done, 5));
    return set;
  };
  const pitched = tones.filter(({ wave }) => wave !== "noise").length;
  const normal = await play();
  assert.deepEqual([normal.audio.tones, normal.audio.files.includes(`decoded ${recording.file}`)], [2 * pitched, false]);
  const shown = await play({ preview: true });
  assert.deepEqual([shown.audio.tones, shown.audio.files], [0, [`decoded ${recording.file}`, `decoded ${recording.file}`]]);
  const without = await play({ preview: true, loadFile: async () => { throw new Error("404"); } });
  assert.equal(without.audio.tones, 2 * pitched);
  assert.deepEqual(without.logger.entries.map(({ event }) => event), ["sound.recording.missing"], "said once, and the other sounds go on");
});

test("nothing piles up while the browser holds the sound back", () => {
  const { audio, player } = make();
  audio.state = "suspended";
  audio.resume = async () => {};
  player.unlock();
  player.handleEvents([hit("x")]);
  assert.equal(audio.tones, 0);
  audio.state = "running";
  player.handleEvents([hit("x")]);
  assert.equal(audio.tones, 1);
});

test("after a failure nothing plays on, the water neither", () => {
  const { audio, player, logger } = make();
  player.unlock();
  player.setLevels({ "sound.water-near": 1 });
  audio.createOscillator = () => { throw new Error("no more"); };
  player.handleEvents([hit("x")]);
  assert.equal(audio.gains[0].cut, true);
  assert.equal(logger.entries.filter(({ event }) => event === "sound.failed").length, 1);
});
