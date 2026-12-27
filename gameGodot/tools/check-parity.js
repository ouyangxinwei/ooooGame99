/**
 * Play the same input in the real game rules (game/rules/step.js, game/input/autopilot.js) and in the Godot trial, and
 * compare every step: player, areas, checkpoints, the fight and the autopilot's own notes.
 *
 * node gameGodot/tools/check-parity.js <path to the Godot 4.8 console program>   (or set GODOT)
 *
 * Most cases start in A02 with every event but the fight done; "the demo" starts in A01 with nothing done. The autopilot
 * has the plans of data/trial.json, and what the trial leaves out (optional things to look at) is not there. Going back after a lost fight follows
 * game/app/controller.js and session-saves.js.
 */
import { spawn } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildGameData } from "../../game/app/game-data.js";
import { deepFreeze } from "../../game/core/freeze.js";
import { createRngState, nextRandom } from "../../game/core/rng.js";
import { planAutopilot } from "../../game/input/autopilot.js";
import { isBodyBlocked } from "../../game/rules/movement.js";
import { createCheckpointAutopilot, createInitialState } from "../../game/rules/state.js";
import { stepGame } from "../../game/rules/step.js";

const TOLERANCE = 1e-9;
const WANDERS = 60;
const WANDER_STEPS = 1200;
const FIGHTS = 120;
const FIGHT_STEPS = 900;
const PARTS = 10;
const FIGHT_EVENT = "CH01-E004";
/** What is compared of each event; the values stand in the same order as in the Godot rules. */
const EVENTS = {
  "event.completed": (c) => [c.eventId],
  "quest.completed": (c) => [c.questId],
  "quest.started": (c) => [c.questId],
  "interaction.rejected": (c) => [c.reason, c.hint ?? ""],
  "exit.blocked": (c) => [c.exitId, c.reason, c.reason === "fighting" ? "" : c.hint ?? ""],
  "exit.reached": (c) => [c.exitId],
  "area.exited": (c) => [c.exitId],
  "area.entered": (c) => [c.exitId],
  "encounter.started": () => [],
  "attack.started": () => [],
  "combat.enemy.phase.changed": (c) => [c.from, c.to],
  "combat.hit": (c) => [c.target === "player" ? "player" : "enemy", c.damage, c.hp],
  "encounter.completed": (c) => [c.playerHp],
  "encounter.failed": (c) => [c.enemyHp],
  "checkpoint.reached": (c) => [c.checkpointId, c.saveable],
};
const PROJECT = fileURLToPath(new URL("../project/", import.meta.url));
const OUT = join(PROJECT, "tests/generated");

const godot = process.argv[2] ?? process.env.GODOT;
if (!godot) throw new Error("Give the path of the Godot console program, or set GODOT.");

const trial = JSON.parse(readFileSync(join(PROJECT, "data/trial.json"), "utf8"));
const full = buildGameData();
const base = createInitialState({ data: deepFreeze(structuredClone(full)), checkpointId: "CH01-CP03", seed: 1 });
const copy = structuredClone(full);
Object.assign(copy.autopilotPlans, trial.autopilotPlans);
for (const { id, autopilot } of trial.checkpoints) copy.checkpoints[id].planStepIndex = autopilot.stepIndex;
const kept = new Set(trial.interactables.map(({ id }) => id));
for (const { id, areaId } of Object.values(copy.interactables)) if (trial.areas[areaId] && !kept.has(id)) delete copy.interactables[id];
const data = deepFreeze(copy);
const done = Object.fromEntries(Object.keys(trial.events).filter((id) => id !== FIGHT_EVENT).map((id) => [id, "completed"]));
/** As the player comes out of the village. */
const fromA02 = { ...trial.start, areaId: "CH01-A02", x: 30, y: 130, facing: "east", stage: "creek_trail", objectiveId: "CH01-OBJ-FOLLOW-CREEK", quests: { "CH01-Q002": "active" }, events: done, checkpointId: null, autopilot: { ...trial.checkpoints.find(({ id }) => id === "CH01-CP03").autopilot, waypointIndex: 0 } };
// Not the last choice of the game either: after it nothing is saved any more.
const otherEvents = Object.fromEntries(Object.keys(data.events).filter((id) => id !== FIGHT_EVENT && data.events[id].kind !== "choice").map((id) => [id, { status: "completed" }]));
const half = trial.config.playerHalfSize;

let rng = createRngState(20261227);
const cases = [...namedCases(), ...wanders(), ...edgeFights(), ...storyFights(), ...randomFights()].map(playReal);
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
const generated = performance.now();
await Promise.all(Array.from({ length: PARTS }, (_, part) => playInGodot(part)));

let steps = 0;
let largest = 0;
const seen = {};
const failures = [];
for (const { name, rows, actual, wants = [] } of cases) {
  if (actual?.length !== rows.length) failures.push(`${name}: ${actual?.length} steps instead of ${rows.length}`);
  const bad = rows.findIndex((want, i) => {
    const got = actual?.[i];
    if (!got) return true;
    steps += 1;
    const gap = Math.max(...want[0].map((value, n) => (value === got[0][n] ? 0 : value === null || got[0][n] === null ? NaN : Math.abs(value - got[0][n]))));
    largest = Math.max(largest, gap);
    return !(gap <= TOLERANCE) || want[0].length !== got[0].length || JSON.stringify(want.slice(1)) !== JSON.stringify(got.slice(1));
  });
  if (bad >= 0) failures.push(`${name}, step ${bad}:\n  game  ${JSON.stringify(rows[bad])}\n  Godot ${JSON.stringify(actual?.[bad])}`);
  // A case that never reached what it is for proves nothing.
  const told = new Set(rows.flatMap((row) => row[2]).map((event) => event.slice(0, 3).join(" ")));
  for (const words of told) seen[words] = (seen[words] ?? 0) + 1;
  for (const wanted of wants) if (![...told].some((words) => words.startsWith(wanted))) failures.push(`${name}: never produced ${wanted}`);
}
for (const type of [...Object.keys(EVENTS), "encounter.restarted", "exit.blocked CH01-A03-EXIT-RUINS fighting"]) {
  if (!Object.keys(seen).some((words) => words.startsWith(type))) failures.push(`no case produced ${type}`);
}
const count = (type) => cases.filter(({ rows }) => rows.some((row) => row[2].some((event) => event.join(" ").startsWith(type)))).length;
console.log(`${cases.length} cases, ${steps} steps, largest difference ${largest}`);
console.log(`${Math.round(generated / 1000)} s for the real rules, ${Math.round((performance.now() - generated) / 1000)} s for Godot`);
console.log(`cases with: a win ${count("encounter.completed")}, a win without a wound ${count(`encounter.completed ${trial.playerStats.maxHp}`)}, a wound ${count("combat.hit player")}, a lost fight ${count("encounter.failed")}, a restart ${count("encounter.restarted")}, an area change ${count("area.entered")}, a closed exit ${count("exit.blocked")}`);
if (failures.length > 0) {
  console.error(`${failures.length} failures`);
  console.error(failures.slice(0, 10).join("\n"));
  process.exit(1);
}
console.log("The Godot trial walks, fights and runs by itself like the real game.");

function playInGodot(part) {
  const mine = cases.filter((_, i) => i % PARTS === part);
  writeFileSync(join(OUT, `cases-${part}.json`), JSON.stringify(mine.map(({ start, inputs }) => ({ start, inputs }))));
  return new Promise((resolve, reject) => {
    const run = spawn(godot, ["--headless", "--path", PROJECT, "--script", "res://tests/replay.gd", "--", String(part)], { timeout: 100_000 });
    let output = "";
    for (const stream of [run.stdout, run.stderr]) stream.on("data", (chunk) => (output += chunk));
    run.on("error", reject);
    run.on("close", (code) => {
      if (code !== 0 || /ERROR/.test(output)) {
        console.error(output.slice(0, 4000));
        process.exit(1);
      }
      JSON.parse(readFileSync(join(OUT, `results-${part}.json`), "utf8")).forEach((actual, i) => (mine[i].actual = actual));
      resolve();
    });
  });
}

function createState({ areaId, x, y, facing, stage, objectiveId, quests, flags, events, checkpointId, autopilot, encounter }) {
  const others = events === trial.start.events ? {} : Object.fromEntries(Object.entries(otherEvents).filter(([id]) => !trial.events[id]));
  const { enemy, ...fight } = encounter ?? {};
  return {
    ...base,
    events: { ...others, ...Object.fromEntries(Object.entries(events).filter(([, status]) => status).map(([id, status]) => [id, { status }])), ...(encounter ? { [FIGHT_EVENT]: { status: "in_progress" } } : {}) },
    flags,
    player: { ...base.player, x, y, facing, moving: false },
    progress: { ...base.progress, areaId, enteredAreaId: areaId, stage, objectiveId, quests, checkpointId },
    world: encounter ? { encounter: { id: trial.encounter.id, ...fight, enemies: [{ typeId: trial.enemyType.id, ...enemy }], turn: null } } : {},
    autopilot: { ...base.autopilot, ...autopilot },
  };
}

/**
 * Play a case with the real rules. play(state, n) says what to do in step n: "auto", [dx, dy, attack], or null at the
 * end; what it did is written down as inputs for Godot.
 */
function playReal({ name, start, play, wants }) {
  // Without any save a lost fight goes back to the start, before the fight.
  const opening = createState({ ...start, encounter: undefined });
  let state = createState(start);
  let saved = opening;
  let failed = false;
  const inputs = [];
  const rows = [];
  for (let n = 0; ; n += 1) {
    const before = failed ? saved : state;
    const asked = play(before, n);
    if (!asked) break;
    const told = failed ? [["encounter.restarted"]] : [];
    state = before;
    failed = false;
    const manual = asked !== "auto";
    const plan = manual ? { intents: [{ type: "move", dx: asked[0], dy: asked[1] }, ...(asked[3] ? [{ type: "interact" }] : []), ...(asked[4] ? [{ type: "advance_dialogue" }] : []), ...(asked[2] ? [{ type: "attack" }] : [])], autopilot: state.autopilot } : planAutopilot(state, data);
    const input = manual ? [asked[0], asked[1], Boolean(asked[2]), Boolean(asked[3]), Boolean(asked[4])] : [];
    const last = inputs.at(-1);
    if (last && JSON.stringify(last.slice(1)) === JSON.stringify(input)) last[0] += 1;
    else inputs.push([1, ...input]);
    const result = stepGame(state, plan, data);
    state = result.state;
    for (const { type, context } of result.events) {
      if (EVENTS[type]) told.push([type, ...EVENTS[type](context)]);
      if (type === "encounter.failed") failed = true;
      if (type === "checkpoint.reached" && context.saveable) {
        const checkpoint = data.checkpoints[state.progress.checkpointId];
        const onItsStep = state.autopilot.planId === checkpoint.planId && state.autopilot.stepIndex === checkpoint.planStepIndex;
        saved = manual || !onItsStep ? { ...state, autopilot: createCheckpointAutopilot(checkpoint, data) } : state;
      }
    }
    rows.push(describe(state, told));
    // The next area is not in the trial: the case ends there.
    if (!trial.areas[state.progress.areaId]) break;
  }
  return { name, start, inputs, rows, wants };
}

/** [numbers that may differ by rounding, whole numbers and words, events]. Same order as in tests/replay.gd. */
function describe({ player, progress, events, flags, world, autopilot: auto }, told) {
  const numbers = [player.x, player.y, auto.bestDistance];
  const exact = [
    player.facing, player.moving, progress.areaId, progress.stage, progress.objectiveId, progress.checkpointId,
    events[FIGHT_EVENT]?.status ?? null, flags.ch01_forest_encounter_done === true,
    auto.planId, auto.stepIndex, auto.phase, auto.routeId, auto.waypointIndex, auto.stallSteps, auto.stuckReason,
    auto.actionSent, auto.waitSteps, auto.seenLineIndex, trial.interactables.map(({ eventId }) => [events[eventId]?.status ?? null, events[eventId]?.lineIndex ?? null]),
    ["CH01-Q001", "CH01-Q002", "CH01-Q003"].map((id) => progress.quests[id] ?? null),
  ];
  if (world.encounter) {
    const { status, player: fighter, enemies: [enemy] } = world.encounter;
    numbers.push(enemy.x, enemy.y);
    if (enemy.telegraph) numbers.push(enemy.telegraph.x, enemy.telegraph.y, enemy.telegraph.radius);
    exact.push(status);
    for (const key of ["hp", "attackPhase", "attackSteps", "invulnSteps", "flashSteps"]) exact.push(fighter[key]);
    for (const key of ["hp", "facing", "phase", "phaseSteps", "cooldownSteps", "invulnSteps", "flashSteps"]) exact.push(enemy[key]);
  }
  return [numbers, exact, told];
}

function random() {
  const next = nextRandom(rng);
  rng = next.rng;
  return next.value;
}

function between(low, high) {
  return low + (high - low) * random();
}

/** Fixed input: [dx, dy, steps]. */
function follow(list) {
  const all = list.flatMap(([dx, dy, count, attack = false]) => Array.from({ length: count }, () => [dx, dy, attack]));
  return (_, n) => all[n] ?? null;
}

function inForest(fields) {
  return { ...fromA02, areaId: "CH01-A03", x: 740, y: 140, stage: "forest_deep", ...fields };
}

/** Walking alone. */
function namedCases() {
  const start = fromA02;
  const over = { events: { ...done, [FIGHT_EVENT]: "completed" } };
  const opened = { ch01_forest_encounter_done: true, ch01_forest_gate_open: true };
  const road = [[1, 0, 242], [0, 1, 45], [1, 0, 78], [0, -1, 45], [1, 0, 300], [1, 0, 60]];
  return [
    { name: "the way from A02 into A03", start, play: follow(road), wants: ["area.entered", "checkpoint.reached CH01-CP03 true"] },
    { name: "A02 exit without its quest", start: { ...start, quests: {} }, play: follow(road), wants: ["exit.blocked CH01-A02-EXIT-DEEP-FOREST quest_missing"] },
    { name: "the closed barrier", start: inForest(over), play: follow([[1, 0, 200]]) },
    { name: "barrier open, fight not done", start: inForest({ flags: { ch01_forest_gate_open: true } }), play: follow([[1, 0, 200], [0, 0, 5], [-1, 0, 60], [1, 0, 80]]), wants: ["exit.blocked CH01-A03-EXIT-RUINS flag_missing"] },
    { name: "out of A03", start: inForest({ ...over, flags: opened }), play: follow([[1, 0, 200]]), wants: ["area.exited"] },
    { name: "a later stage does not go back", start: { ...start, x: 900, stage: "waterway_ruins" }, play: follow([[1, 0, 60]]) },
    { name: "a flag that is not exactly true", start: inForest({ flags: { ch01_forest_gate_open: 1 } }), play: follow([[1, 0, 100]]) },
    // Exactly at an edge: touching is no overlap, and a trigger holds its left and top edge only.
    ...[[470, 393, 1, 0], [470, 423, -1, 0], [449, 408, 0, 1], [492, 408, 0, -1]].map(([x, y, dx, dy]) => ({ name: `along a rock from ${x},${y}`, start: inForest({ x, y }), play: follow([[dx, dy, 8]]) })),
    ...[[928, 110], [928, 150], [927.999, 130]].map(([x, y]) => ({ name: `edge of the exit at ${x},${y}`, start: { ...start, x, y }, play: follow([[0, 0, 2]]) })),
    { name: "standing in an open exit without moving", start: { ...start, x: 940 }, play: follow([[0, 0, 3]]) },
    { name: "a checkpoint twice", start: { ...start, x: 90 }, play: follow([[1, 0, 10], [-1, 0, 10], [1, 0, 30]]), wants: ["checkpoint.reached CH01-CP03 true"] },
    { name: "CP05 before the fight", start: inForest({ x: 520, y: 236 }), play: follow([[0, -1, 20]]) },
    { name: "CP05 after the fight", start: inForest({ ...over, flags: { ch01_forest_encounter_done: true }, x: 520, y: 236 }), play: follow([[0, -1, 20]]), wants: ["checkpoint.reached CH01-CP05 true"] },
  ];
}

/** Random walks from random places, also with the part directions of a stick and blows into the air. */
function wanders() {
  return Array.from({ length: WANDERS }, (_, n) => {
    const areaId = n % 2 === 0 ? "CH01-A02" : "CH01-A03";
    const flags = n % 4 === 3 ? { ch01_forest_gate_open: true } : {};
    return { name: `wander ${n}`, start: { ...fromA02, areaId, ...freePlace(areaId, flags, half), flags }, play: wander(WANDER_STEPS) };
  });
}

function wander(limit) {
  let left = 0;
  let way;
  return (_, n) => {
    if (n >= limit) return null;
    if (left === 0) {
      left = 1 + Math.floor(between(0, 120));
      const stick = random() < 0.3;
      const pick = () => (stick ? between(-1, 1) : Math.floor(between(0, 3)) - 1);
      way = [pick(), pick(), random() < 0.15];
    }
    left -= 1;
    return way;
  };
}

function freePlace(areaId, flags, size) {
  for (;;) {
    const [x, y] = [between(0, 960), between(0, 540)];
    if (!isBodyBlocked(x, y, size, data.areas[areaId], flags)) return { x, y };
  }
}

/** A fight in the middle: where both stand and what they are doing. */
function fightAt(player, enemy, fighter = {}, fields = {}) {
  return inForest({
    ...player,
    encounter: {
      status: "active",
      player: { hp: 3, attackPhase: "none", attackSteps: 0, invulnSteps: 0, flashSteps: 0, ...fighter },
      enemy: { facing: "west", hp: 3, phase: "approach", phaseSteps: 0, cooldownSteps: 0, invulnSteps: 0, flashSteps: 0, telegraph: null, ...enemy },
    },
    ...fields,
  });
}

/** Exactly at the limit of each rule, and the step in which two things happen at once. */
function edgeFights() {
  const type = trial.enemyType;
  const wait = follow([[0, 0, 60]]);
  const strike = follow([[0, 0, 1, true], [0, 0, 30]]);
  const list = [];
  for (const [side, far] of [["at", 34], ["just outside", 34.001]]) list.push({ name: `windup ${side} the attack distance`, start: fightAt({ x: 300, y: 300 }, { x: 300 + far, y: 300 }), play: wait });
  // Half the enemy (10) and the reach (28): at 38 they only touch.
  for (const far of [38, 37.999]) {
    for (const [facing, dx, dy] of [["east", 1, 0], ["west", -1, 0], ["south", 0, 1], ["north", 0, -1]]) {
      list.push({ name: `a blow to the ${facing} at ${far}`, start: fightAt({ x: 340, y: 300, facing }, { x: 340 + dx * far, y: 300 + dy * far, phase: "recovery" }), play: strike, wants: far < 38 ? ["combat.hit enemy"] : [] });
    }
  }
  for (const aside of [22, 21.999, -22, -21.999]) list.push({ name: `a blow past the enemy at ${aside}`, start: fightAt({ x: 340, y: 300, facing: "east" }, { x: 360, y: 300 + aside, phase: "recovery" }), play: strike });
  // The marked circle reaches the body at exactly 22 + 8.
  const marked = { x: 340, y: 300, phase: "windup", phaseSteps: type.windupSteps - 2, telegraph: { x: 318, y: 300, radius: type.telegraphRadius } };
  for (const [x, y, hit] of [[288, 300, true], [287.999, 300, false], [318, 330, true], [318, 330.001, false], [295, 323, false], [296, 322, true]]) {
    list.push({ name: `marked area against ${x},${y}`, start: fightAt({ x, y }, marked), play: wait, wants: hit ? ["combat.hit player 1"] : [] });
  }
  const recovering = { x: 325, y: 300, phase: "recovery" };
  const near = { x: 300, y: 300, facing: "east" };
  return [
    ...list,
    { name: "a wounded player is safe for a while", start: fightAt({ x: 318, y: 300 }, marked, { invulnSteps: 2 }), play: wait, wants: ["combat.hit player"] },
    { name: "a player safe for one step more", start: fightAt({ x: 318, y: 300 }, marked, { invulnSteps: 3 }), play: wait },
    { name: "a blow while the enemy cannot be hurt", start: fightAt(near, { ...recovering, invulnSteps: 12 }), play: follow([[0, 0, 90, true]]), wants: ["combat.hit enemy"] },
    { name: "the last blow falls in the step of the strike", start: fightAt(near, { ...marked, x: 325, hp: 1, phaseSteps: type.windupSteps - 7 }), play: strike, wants: ["encounter.completed 3"] },
    { name: "both hit in the same step", start: fightAt(near, { ...marked, x: 325, hp: 2, phaseSteps: type.windupSteps - 7 }), play: strike, wants: ["combat.hit player 1", "combat.hit enemy 1"] },
    { name: "the last health is lost", start: fightAt({ x: 318, y: 300 }, marked, { hp: 1 }), play: follow([[1, 0, 200, true]]), wants: ["encounter.failed", "encounter.restarted"] },
    { name: "both stand on the same point", start: fightAt({ x: 340, y: 300 }, { x: 340, y: 300 }), play: wait, wants: ["combat.hit player"] },
    { name: "the autopilot on the middle of the marked area", start: fightAt({ x: 318, y: 300 }, { ...marked, phaseSteps: 0 }), play: (_, n) => (n < 900 ? "auto" : null) },
    { name: "the autopilot on enemy and marked area", start: fightAt({ x: 340, y: 300 }, { ...marked, phaseSteps: 0, telegraph: { x: 340, y: 300, radius: 22 } }), play: (_, n) => (n < 100 ? "auto" : null) },
    { name: "nobody leaves during a fight", start: fightAt({ x: 910, y: 140 }, { x: 860, y: 141 }, {}, { flags: { ch01_forest_gate_open: true } }), play: (state, n) => (n < 40 ? [1, 0, false] : n < 1500 ? hands(state) : null), wants: ["exit.blocked CH01-A03-EXIT-RUINS fighting"] },
    // The trigger holds its left and top edge only.
    ...[[280, 300], [279.999, 300], [480, 300], [479.999, 300], [300, 220], [300, 380], [300, 379.999]].map(([x, y]) => ({ name: `edge of the fight at ${x},${y}`, start: inForest({ x, y }), play: follow([[0, 0, 20]]) })),
    { name: "a blow before and at the start of the fight", start: inForest({ x: 270, y: 300 }), play: follow([[1, 0, 30, true]]), wants: ["encounter.started", "attack.started"] },
  ];
}

/** What a player could press to do what the autopilot would do: whole directions only. */
function hands(state) {
  const { intents } = planAutopilot({ ...state, autopilot: { ...state.autopilot, planId: "CH01-A03-PLAN", stepIndex: 1, phase: "running", stallSteps: 0 } }, data);
  const move = intents.find(({ type }) => type === "move") ?? { dx: 0, dy: 0 };
  const key = (value) => (Math.abs(value) > 0.38 ? Math.sign(value) : 0);
  return [key(move.dx), key(move.dy), intents.some(({ type }) => type === "attack")];
}

/** Whole runs. */
function storyFights() {
  const isOver = (state) => state.events[FIGHT_EVENT]?.status === "completed";
  const auto = (limit) => (_, n) => (n < limit ? "auto" : null);
  let rest = 0;
  const stands = (state) => (state.world.encounter ? [0, 0, false] : null);
  let lost = 0;
  const once = (then) => (state, n) => {
    if (n === 0) lost = 0;
    if (state.world.encounter?.status === "failed" || (lost === 0 && state.world.encounter?.player.hp === 0)) lost += 1;
    return then(state, n);
  };
  let started = false;
  return [
    { name: "the demo", start: trial.start, play: auto(4000), wants: ["area.exited CH01-A03-EXIT-RUINS", "encounter.completed", "checkpoint.reached CH01-CP05 true", "quest.started CH01-Q003", "event.completed CH01-E005"] },
    { name: "keys at random in the village", start: trial.start, play: (state, n) => (n < 900 ? [Math.sign(random() - 0.4), 0, false, random() < 0.05, random() < 0.05] : n < 1500 ? [state.player.x < 600 ? 1 : -1, 0, false, n % 40 === 0, n % 25 === 0] : null), wants: ["event.completed CH01-E002", "interaction.rejected already_completed"] },
    { name: "the lever too early", start: inForest({ x: 640, y: 205, events: { ...done, "CH01-E005": undefined, "CH01-E012": undefined } }), play: (_, n) => (n < 30 ? [0, 0, false, n % 10 === 0, false] : null), wants: ["interaction.rejected precondition"] },
    { name: "the barrier read twice, by hand", start: inForest({ x: 735, y: 140, events: { ...done, "CH01-E005": undefined, "CH01-E012": undefined } }), play: (_, n) => (n < 120 ? [0, 0, false, n % 30 === 0, n % 30 === 15] : null), wants: ["event.completed CH01-E012", "quest.started CH01-Q003"] },
    { name: "the demo at a closed exit", start: { ...fromA02, quests: {} }, play: auto(1500), wants: ["exit.blocked"] },
    { name: "the autopilot against a wall", start: { ...fromA02, x: 392, y: 408, autopilot: { ...fromA02.autopilot, waypointIndex: 2 } }, play: auto(400) },
    {
      // The first fight is lost standing still; the autopilot goes on from CP04 and wins.
      name: "lost, back to CP04, won",
      start: fromA02,
      play: (state, n) => {
        if (n === 0) [started, lost] = [false, 0];
        if (state.world.encounter) started = true;
        else if (started) lost = 1;
        return n >= 4600 ? null : lost === 0 && state.world.encounter ? [0, 0, false] : "auto";
      },
      wants: ["encounter.failed", "encounter.restarted", "encounter.completed 3"],
    },
    {
      // Past CP04, back over it in the fight (not saved), then lost: CP03 is the last save.
      name: "a checkpoint touched in a fight is not saved",
      start: inForest({ x: 106, y: 330, areaId: "CH01-A03" }),
      play: once((state, n) => (n < 125 ? [1, 0, false] : n < 150 ? [0, -1, false] : n < 280 ? [-1, 0, false] : n < 1300 ? stands(state) ?? [0, 0, false] : null)),
      wants: ["checkpoint.reached CH01-CP04 false", "encounter.failed", "encounter.restarted"],
    },
    {
      name: "by hand from A02 to the barrier",
      start: { ...fromA02, x: 930, y: 130 },
      play: (state, n) => {
        if (n === 0) rest = 0;
        if (state.progress.areaId === "CH01-A02") return [1, 0, false];
        if (!isOver(state)) return state.world.encounter ? hands(state) : [1, 0, false];
        rest += 1;
        return rest < 700 ? "auto" : null;
      },
      wants: ["encounter.completed"],
    },
  ];
}

/** Fights from random places, also right beside walls, played well, badly and not at all. */
function randomFights() {
  const { halfSize } = trial.enemyType;
  const area = data.areas["CH01-A03"];
  return Array.from({ length: FIGHTS }, (_, n) => {
    let player = freePlace("CH01-A03", {}, half);
    let enemy = freePlace("CH01-A03", {}, halfSize);
    // Every third pair stands close; every fourth player touches a wall or the edge of the map.
    if (n % 3 === 0) {
      do enemy = { x: player.x + between(-80, 80), y: player.y + between(-80, 80) };
      while (isBodyBlocked(enemy.x, enemy.y, halfSize, area, {}));
    }
    if (n % 4 === 1) {
      const [dx, dy] = [[1, 0], [-1, 0], [0, 1], [0, -1]][Math.floor(between(0, 4))];
      while (!isBodyBlocked(player.x + dx, player.y + dy, half, area, {})) player = { x: player.x + dx, y: player.y + dy };
    }
    const wild = wander(FIGHT_STEPS);
    const styles = [
      (state, i) => (random() < 0.2 ? wild(state, i) : hands(state)),
      (state) => hands(state),
      wild,
      () => "auto",
      () => [0, 0, true],
      () => [0, 0, false],
    ];
    const style = styles[n % styles.length];
    const start = fightAt(player, enemy, { hp: 1 + Math.floor(between(0, 3)) }, { autopilot: { ...fromA02.autopilot, planId: "CH01-A03-PLAN", stepIndex: 1, phase: "running", routeId: null } });
    return { name: `fight ${n}`, start, play: (state, i) => (i < FIGHT_STEPS ? style(state, i) : null) };
  });
}
