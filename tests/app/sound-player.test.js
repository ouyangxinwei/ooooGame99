import test from "node:test";
import assert from "node:assert/strict";
import { createSoundPlayer, findSounds } from "../../game/app/sound-player.js";
import { validateGameData } from "../../game/rules/data-check.js";
import { createRecordingLogger, loadGameData, withChanges } from "../fixtures/game-data.js";

const data = loadGameData();
const hit = (target) => ({ type: "combat.hit", context: { target } });

/** A stand-in AudioContext that counts what is started. */
function fakeContext() {
  const param = () => ({ value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} });
  const node = (extra) => ({ connect: (next) => next, ...extra });
  const audio = { currentTime: 0, state: "running", destination: node(), tones: 0, files: [],
    createGain: () => node({ gain: param() }),
    createOscillator: () => node({ frequency: param(), start: () => { audio.tones += 1; }, stop() {} }),
    createBufferSource: () => node({ start() { audio.files.push(this.buffer); } }),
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
    [(c) => { c.soundCues.push({ event: "none", sound: "sound.gain" }); }, "unknown rule event"],
    [(c) => { c.soundCues.push({ event: "combat.hit", sound: "none" }); }, "sound none is missing"],
    [(c) => { c.sounds["sound.gain"].tones[0].wave = "none"; }, "a known wave"],
  ]) assert.throws(() => validateGameData(withChanges(change)), (e) => e.context.problems.some((p) => p.includes(message)), message);
});
