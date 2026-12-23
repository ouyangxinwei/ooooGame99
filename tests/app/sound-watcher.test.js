import test from "node:test";
import assert from "node:assert/strict";
import { createSoundWatcher, getWaterDistance } from "../../game/app/sound-watcher.js";
import { loadGameData } from "../fixtures/game-data.js";

const data = loadGameData();
const at = (areaId, x, y, { flags = {}, runStatus = "running" } = {}) => ({ runStatus, state: { progress: { areaId }, flags, player: { x, y } } });
const types = ({ events }) => events.map(({ type }) => type);

test("steps are heard along the way, on stone or earth, and not after a change of place", () => {
  for (const [areaId, ground] of [["CH01-A01", "earth"], ["CH01-A05", "stone"]]) {
    const watcher = createSoundWatcher(data);
    const steps = [];
    for (let x = 100; x <= 260; x += 1.5) steps.push(...watcher.observe(at(areaId, x, 270), 0).events);
    assert.ok(steps.length >= 5 && steps.length <= 8, String(steps.length));
    assert.ok(steps.every(({ context }) => context.ground === ground));
    assert.deepEqual(types(watcher.observe(at(areaId, 600, 270), 0)), []);
    assert.deepEqual(types(watcher.observe(at("CH01-A06", 603, 270), 0)), []);
  }
});

test("standing still and pausing are silent", () => {
  const watcher = createSoundWatcher(data);
  for (let i = 0; i < 200; i += 1) assert.deepEqual(types(watcher.observe(at("CH01-A04", 600, 200), 0)), []);
  assert.ok(watcher.observe(at("CH01-A04", 600, 200), 0).levels["sound.water-near"] > 0.7);
  assert.equal(watcher.observe(at("CH01-A04", 600, 200, { runStatus: "paused" }), 0).levels["sound.water-near"], 0);
});

test("a window is heard when it opens and closes, not when the page appears", () => {
  const watcher = createSoundWatcher(data);
  const see = (depth) => types(watcher.observe(at("CH01-A01", 100, 100), depth));
  assert.deepEqual([see(1), see(1), see(2), see(1), see(0)], [[], [], ["window.opened"], ["window.closed"], ["window.closed"]]);
});

test("water is heard only where it runs now", () => {
  const distance = (areaId, x, y, flags) => getWaterDistance(at(areaId, x, y, { flags }).state, data);
  assert.equal(distance("CH01-A01", 300, 430), Infinity, "the canal of the village is dry");
  assert.equal(distance("CH01-A02", 300, 270), Infinity, "still puddles make no sound");
  assert.equal(distance("CH01-A06", 300, 430, {}), Infinity);
  assert.equal(distance("CH01-A06", 300, 430, { ch01_node_stabilized: true }), 0);
  assert.equal(distance("CH01-A04", 632, 100, {}), 0);
  assert.ok(distance("CH01-A04", 900, 200, {}) > 200);
  assert.equal(distance("CH01-A04", 900, 200, { ch01_diversion_aligned: true }), 0);
});

test("steps are as many on a fast screen, where some frames have no logic step", () => {
  const count = (repeat) => {
    const watcher = createSoundWatcher(data);
    let steps = 0;
    for (let x = 100; x <= 260; x += 1.5) for (let i = 0; i < repeat; i += 1) steps += watcher.observe(at("CH01-A01", x, 270), 0).events.length;
    return steps;
  };
  assert.ok(count(1) >= 5);
  assert.equal(count(3), count(1));
});

test("wind and insects belong to their areas and stop with every pause and window", () => {
  const levels = (areaId, options, depth = 0) => createSoundWatcher(data).observe(at(areaId, 100, 270, options), depth).levels;
  const heard = (areaId) => ["sound.wind", "sound.insects"].filter((id) => levels(areaId)[id] > 0);
  assert.deepEqual(Object.keys(data.areas).filter((id) => id.startsWith("CH01")).map(heard), [["sound.wind"], ["sound.wind", "sound.insects"], ["sound.wind", "sound.insects"], ["sound.wind"], [], ["sound.wind"]]);
  for (const quiet of [levels("CH01-A03", { runStatus: "paused" }), levels("CH01-A03", { runStatus: "not_started" }), levels("CH01-A03", {}, 1)]) {
    assert.deepEqual([quiet["sound.wind"], quiet["sound.insects"]], [0, 0]);
  }
  const { "sound.wind": wind, "sound.insects": insects, "sound.water-near": water } = data.soundLoops;
  assert.ok(wind.volume < water.volume);
  // A pure tone sounds much louder than wind at the same number.
  assert.ok(insects.volume * 5 < wind.volume);
});

test("the city, the station and the halls below have their own air; the station only once it works", () => {
  const LOOPS = ["sound.wind", "sound.city-air", "sound.station-run", "sound.deep-air", "sound.far-water", "sound.drips"];
  const heard = (areaId, options, depth = 0) => {
    const { levels } = createSoundWatcher(data).observe(at(areaId, 100, 270, options), depth);
    return LOOPS.filter((id) => levels[id] > 0).map((id) => id.slice(6)).join(" ");
  };
  assert.equal(heard("CH02-A04"), "wind city-air");
  assert.equal(heard("CH02-A05"), "wind city-air");
  const running = { flags: { ch02_station_running: true } };
  assert.equal(heard("CH02-A05", running), "wind city-air station-run");
  assert.equal(heard("CH02-A04", running), "wind city-air", "only at the station");
  assert.equal(heard("CH03-A01"), "deep-air far-water drips");
  assert.equal(heard("CH03-A05"), "deep-air drips", "behind the gate nothing moves");
  assert.equal(heard("CH04-A01"), "deep-air far-water");
  assert.equal(heard("CH04-A02"), "deep-air far-water");
  assert.equal(heard("CH04-A03"), "deep-air far-water");
  assert.equal(heard("CH03-A04"), "wind", "above the ground again");
  assert.equal(heard("CH02-A05", { ...running, runStatus: "paused" }), "");
  assert.equal(heard("CH03-A01", {}, 1), "");
  for (const { id, ground } of Object.values(data.areas).filter(({ id }) => /^CH0[2-4]/.test(id))) {
    assert.equal(heard(id).includes("deep-air"), ground === "ruins", `${id}: below the ground, and only there`);
  }
});

test("water is silent behind the bag and the shop, which do not pause the game", () => {
  assert.equal(createSoundWatcher(data).observe(at("CH01-A04", 632, 100), 1).levels["sound.water-near"], 0);
});
