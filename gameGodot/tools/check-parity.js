/**
 * Play the same input in the real game rules (game/rules/step.js) and in the Godot trial, and compare every step.
 *
 * node gameGodot/tools/check-parity.js <path to the Godot 4.8 console program>   (or set GODOT)
 *
 * Fights and dialogues are not in the trial, so the real rules run without encounters and with every event done.
 */
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildGameData } from "../../game/app/game-data.js";
import { deepFreeze } from "../../game/core/freeze.js";
import { createRngState, nextRandom } from "../../game/core/rng.js";
import { isBodyBlocked } from "../../game/rules/movement.js";
import { createInitialState } from "../../game/rules/state.js";
import { stepGame } from "../../game/rules/step.js";

const TOLERANCE = 1e-9;
const WANDERS = 60;
const WANDER_STEPS = 1200;
const EVENT_TYPES = new Set(["exit.blocked", "exit.reached", "area.exited", "area.entered"]);
const PROJECT = fileURLToPath(new URL("../project/", import.meta.url));
const OUT = join(PROJECT, "tests/generated");

const godot = process.argv[2] ?? process.env.GODOT;
if (!godot) throw new Error("Give the path of the Godot console program, or set GODOT.");

const trial = JSON.parse(readFileSync(join(PROJECT, "data/trial.json"), "utf8"));
const copy = structuredClone(buildGameData());
copy.encounters = {};
const data = deepFreeze(copy);
const base = createInitialState({ data, checkpointId: "CH01-CP03", seed: 1 });
const allDone = Object.fromEntries(Object.keys(data.events).map((id) => [id, { status: "completed" }]));

const cases = [...namedCases(), ...wanders()];
const expected = cases.map(playReal);
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
writeFileSync(join(OUT, "cases.json"), JSON.stringify(cases));
const run = spawnSync(godot, ["--headless", "--path", PROJECT, "--script", "res://tests/replay.gd"], { encoding: "utf8", timeout: 100_000 });
if (run.error || run.status !== 0 || /ERROR/.test(run.stdout + run.stderr)) {
  console.error(run.error ?? "", run.stdout, run.stderr);
  process.exit(1);
}
const actual = JSON.parse(readFileSync(join(OUT, "results.json"), "utf8"));

let steps = 0;
let largest = 0;
const seen = {};
const failures = [];
cases.forEach(({ name }, c) => {
  if (actual[c]?.length !== expected[c].length) failures.push(`${name}: ${actual[c]?.length} steps instead of ${expected[c].length}`);
  const bad = expected[c].findIndex((want, i) => {
    const got = actual[c]?.[i];
    if (!got) return true;
    steps += 1;
    const gap = Math.max(Math.abs(want[0] - got[0]), Math.abs(want[1] - got[1]));
    largest = Math.max(largest, gap);
    for (const event of want[6]) seen[event.split(" ")[0]] = (seen[event.split(" ")[0]] ?? 0) + 1;
    return !(gap <= TOLERANCE) || JSON.stringify(want.slice(2)) !== JSON.stringify(got.slice(2));
  });
  if (bad >= 0) failures.push(`${name}, step ${bad}:\n  game  ${JSON.stringify(expected[c][bad])}\n  Godot ${JSON.stringify(actual[c]?.[bad])}`);
});
// A comparison that never reached the interesting places proves nothing.
for (const type of EVENT_TYPES) if (!seen[type]) failures.push(`no case produced ${type}`);
console.log(`${cases.length} cases, ${steps} steps, largest difference ${largest}, events ${JSON.stringify(seen)}`);
if (failures.length > 0) {
  console.error(failures.slice(0, 10).join("\n"));
  process.exit(1);
}
console.log("The Godot trial moves and changes areas like the real game.");

/** One row for each step: x, y, facing, moving, area, stage, events. */
function playReal({ start, inputs }) {
  const { areaId, x, y, facing, stage, objectiveId, quests, flags } = start;
  let state = { ...base, events: allDone, flags, player: { ...base.player, x, y, facing, moving: false }, progress: { ...base.progress, areaId, enteredAreaId: areaId, stage, objectiveId, quests } };
  const rows = [];
  for (const [dx, dy, count] of inputs) {
    for (let i = 0; i < count; i += 1) {
      const result = stepGame(state, { intents: [{ type: "move", dx, dy }], autopilot: state.autopilot }, data);
      state = result.state;
      const events = result.events.filter(({ type }) => EVENT_TYPES.has(type)).map(({ type, context }) => [type, context.exitId, context.reason].filter(Boolean).join(" "));
      const { player, progress } = state;
      rows.push([player.x, player.y, player.facing, player.moving, progress.areaId, `${progress.stage} ${progress.objectiveId}`, events]);
      // The next area is not in the trial: the case ends there.
      if (!trial.areas[progress.areaId]) return rows;
    }
  }
  return rows;
}

function namedCases() {
  const { start } = trial;
  const opened = { ch01_forest_encounter_done: true, ch01_forest_gate_open: true };
  const inForest = { ...start, areaId: "CH01-A03", x: 740, y: 140, stage: "forest_deep" };
  const road = [[1, 0, 242], [0, 1, 45], [1, 0, 78], [0, -1, 45], [1, 0, 300], [1, 0, 60]];
  return [
    { name: "the way from A02 into A03", start, inputs: road },
    { name: "A02 exit without its quest", start: { ...start, quests: {} }, inputs: road },
    { name: "the closed barrier", start: inForest, inputs: [[1, 0, 200]] },
    { name: "barrier open, fight not done", start: { ...inForest, flags: { ch01_forest_gate_open: true } }, inputs: [[1, 0, 200], [0, 0, 5], [-1, 0, 60], [1, 0, 80]] },
    { name: "out of A03", start: { ...inForest, flags: opened }, inputs: [[1, 0, 200]] },
    { name: "a later stage does not go back", start: { ...start, x: 900, stage: "waterway_ruins" }, inputs: [[1, 0, 60]] },
    { name: "a flag that is not exactly true", start: { ...inForest, flags: { ch01_forest_gate_open: 1 } }, inputs: [[1, 0, 100]] },
    // Exactly at an edge: touching is no overlap, and a trigger holds its left and top edge only.
    ...[[470, 393, 1, 0], [470, 423, -1, 0], [449, 408, 0, 1], [492, 408, 0, -1]].map(([x, y, dx, dy]) => ({ name: `along a rock from ${x},${y}`, start: { ...inForest, x, y }, inputs: [[dx, dy, 8]] })),
    ...[[928, 110], [928, 150], [927.999, 130]].map(([x, y]) => ({ name: `edge of the exit at ${x},${y}`, start: { ...start, x, y }, inputs: [[0, 0, 2]] })),
    { name: "standing in an open exit without moving", start: { ...start, x: 940 }, inputs: [[0, 0, 3]] },
  ];
}

/** Random walks from random places, also with the part directions of a stick. */
function wanders() {
  let rng = createRngState(20261227);
  const random = () => {
    const next = nextRandom(rng);
    rng = next.rng;
    return next.value;
  };
  const between = (low, high) => low + (high - low) * random();
  return Array.from({ length: WANDERS }, (_, n) => {
    const areaId = n % 2 === 0 ? "CH01-A02" : "CH01-A03";
    const flags = n % 4 === 3 ? { ch01_forest_gate_open: true } : {};
    const half = trial.config.playerHalfSize;
    let x;
    let y;
    do {
      x = between(0, 960);
      y = between(0, 540);
    } while (isBodyBlocked(x, y, half, data.areas[areaId], flags));
    const inputs = [];
    for (let left = WANDER_STEPS; left > 0; ) {
      const count = Math.min(left, 1 + Math.floor(between(0, 120)));
      const stick = random() < 0.3;
      const pick = () => (stick ? between(-1, 1) : Math.floor(between(0, 3)) - 1);
      inputs.push([pick(), pick(), count]);
      left -= count;
    }
    return { name: `wander ${n}`, start: { ...trial.start, areaId, x, y, flags }, inputs };
  });
}
