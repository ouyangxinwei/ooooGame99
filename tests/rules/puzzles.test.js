// Longer than 400 lines on purpose (standard 3.3): the rules and the checks of puzzles use the same examples.
// 0149: the rules all puzzles share, on the rooms of ?trial=puzzles.
import assert from "node:assert/strict";
import { test } from "node:test";
import { buildGameData } from "../../game/app/game-data.js";
import { deepFreeze } from "../../game/core/freeze.js";
import { PUZZLE_PARTS, createPuzzleLayer } from "../../game/render/puzzle-layer.js";
import { LOOKS } from "../../game/render/ruins-layer.js";
import { planAutopilot } from "../../game/input/autopilot.js";
import { RULE_EVENT } from "../../game/rules/constants.js";
import { validateGameData } from "../../game/rules/data-check.js";
import { createInteractIntent, createMoveIntent, createPerceiveIntent } from "../../game/rules/intents.js";
import { isBodyBlocked } from "../../game/rules/movement.js";
import { getPerceivedPaths } from "../../game/rules/perception.js";
import { getInteractionPrompt, getPuzzleParts } from "../../game/rules/queries.js";
import { createInitialState } from "../../game/rules/state.js";
import { stepGame } from "../../game/rules/step.js";
import { readSaveText, saveToText, serializeSave } from "../../game/save/save-codec.js";
import { loadGameData } from "../fixtures/game-data.js";

const data = buildGameData({ trial: "puzzles" });
const SPLIT = "TRIAL-PUZZLE-SPLIT";
const JOIN = "TRIAL-PUZZLE-JOIN";
const WAYS = "TRIAL-PUZZLE-WAYS";
const PAIR = "TRIAL-PUZZLE-PAIR";
const LEVEL = "TRIAL-PUZZLE-LEVEL";
const META = { createdAt: "2026-12-22T00:00:00.000Z", gameVersion: "test" };

const newRun = () => createInitialState({ data, checkpointId: data.config.startCheckpointId, seed: 1 });
const step = (state, ...intents) => stepGame(deepFreeze(state), { intents, autopilot: state.autopilot }, data);

/** The state with the player beside a thing, as if they had walked there. */
function beside(state, targetId, { dx = 0, dy = 38 } = {}) {
  const { areaId, markerId } = data.interactables[targetId];
  const marker = data.areas[areaId].markers.find(({ id }) => id === markerId);
  const stage = data.stages.find((id) => data.stageInfo[id].areaId === areaId);
  return { ...state, player: { ...state.player, x: marker.x + dx, y: marker.y + dy }, progress: { ...state.progress, areaId, enteredAreaId: areaId, stage } };
}
const operate = (state, targetId, place) => step(beside(state, targetId, place), createInteractIntent());
const typesOf = ({ events }) => events.map(({ type }) => type);

/** Every state of places reachable by operating the things of a puzzle, with the shortest way to each. */
function explore(targetIds, start = beside(newRun(), targetIds[0])) {
  const keyOf = (state) => JSON.stringify([...getPuzzleParts(state, data)]);
  const found = new Map([[keyOf(start), { state: start, way: [] }]]);
  for (const { state, way } of found.values()) {
    for (const id of targetIds) {
      const { state: next } = operate(state, id);
      if (!found.has(keyOf(next))) found.set(keyOf(next), { state: next, way: [...way, id] });
    }
  }
  return [...found.values()];
}

test("a new game already has the water where the parts let it go; chapter 1 has no puzzle and no such flag", () => {
  const { flags } = newRun();
  assert.equal(flags.puzzle_split_right_share_3, true);
  assert.equal(flags.puzzle_split_left_leaks, true);
  assert.equal(flags.puzzle_level_mid, true);
  assert.equal(flags.puzzle_level_low, undefined);
  const chapter = loadGameData();
  assert.deepEqual(createInitialState({ data: chapter, checkpointId: chapter.config.startCheckpointId, seed: 1 }).flags, {});
});

test("dividing the water: 12 states, one of them enough for both sides, and only visible water changes with the parts", () => {
  const parts = ["GATE", "BOARD-WEST", "BOARD-EAST"].map((name) => `${SPLIT}-${name}`);
  const all = explore(parts);
  const solved = all.filter(({ state }) => state.events["TRIAL-PUZZLES-E-SPLIT"]);
  assert.equal(solved.length, 1);
  // From a state before the last one every other combination can still be reached; 12 in all.
  assert.equal(all.length, 12);
  assert.deepEqual(solved[0].state.puzzles["puzzle.trial-split"], { gate: 1, west: 1, east: 1 });
  for (const { state } of all) {
    const shown = (name) => [1, 2, 3].filter((n) => state.flags[`puzzle_split_${name}_${n}`]);
    // No water comes from nowhere: what both sides are sent is always four.
    assert.equal(shown("left_share")[0] + shown("right_share")[0], 4);
    assert.ok(shown("left_net").length <= 1 && shown("right_net").length <= 1);
  }
});

test("solved, the event is completed once, the parts stay where they are and the reset does nothing", () => {
  let state = newRun();
  for (const name of ["GATE", "BOARD-WEST"]) ({ state } = operate(state, `${SPLIT}-${name}`));
  const last = operate(state, `${SPLIT}-BOARD-EAST`);
  assert.deepEqual(last.events.filter(({ type }) => type === RULE_EVENT.EVENT_COMPLETED).map(({ context }) => context.cause), ["puzzle_solved"]);
  assert.equal(last.state.flags.trial_puzzle_split_done, true);
  assert.equal(last.state.progress.objectiveId, "TRIAL-PUZZLES-OBJ-ON");
  for (const name of ["GATE", "BOARD-WEST", "RESET"]) {
    const again = operate(last.state, `${SPLIT}-${name}`);
    assert.deepEqual(again.state.puzzles, last.state.puzzles);
    assert.deepEqual(typesOf(again), [RULE_EVENT.INTERACTION_REJECTED]);
    assert.equal(getInteractionPrompt(beside(last.state, `${SPLIT}-${name}`), data), null);
  }
});

test("before that, the reset puts everything back, also the flags", () => {
  const start = newRun();
  let state = start;
  for (const name of ["GATE", "GATE", "BOARD-EAST"]) ({ state } = operate(state, `${SPLIT}-${name}`));
  assert.notDeepEqual(state.flags, start.flags);
  const back = operate(state, `${SPLIT}-RESET`);
  assert.deepEqual(back.state.flags, start.flags);
  assert.equal(back.state.events["TRIAL-PUZZLES-E-SPLIT"], undefined);
  assert.ok(typesOf(back).includes(RULE_EVENT.PUZZLE_RESET));
});

test("joining the channel: only one way through three of the four stones carries the water to the basin", () => {
  const all = explore(["A", "B", "C", "D"].map((name) => `${JOIN}-${name}`));
  const solved = all.filter(({ state }) => state.events["TRIAL-PUZZLES-E-JOIN"]);
  // The fourth stone may lie as it likes: everything else is decided.
  assert.deepEqual(new Set(solved.map(({ state }) => state.puzzles["puzzle.trial-join"]).map(({ a, c, d }) => `${a}${c}${d}`)), new Set(["201"]));
  assert.equal(solved.length, 4);
  assert.equal(Math.min(...solved.map(({ way }) => way.length)), 5);
  // The water is where stones let it through, compared with following the openings themselves.
  const OPEN = { elbow: [["n", "e"], ["e", "s"], ["s", "w"], ["w", "n"]], straight: [["n", "s"], ["w", "e"]] };
  const AT = { a: [0, 0], b: [1, 0], c: [0, 1], d: [1, 1] };
  const GO = { n: [0, -1, "s"], s: [0, 1, "n"], e: [1, 0, "w"], w: [-1, 0, "e"] };
  for (const { state } of all) {
    const places = state.puzzles["puzzle.trial-join"] ?? { a: 0, b: 1, c: 2, d: 0 };
    const wet = new Set();
    let [x, y, from] = [0, 0, "w"];
    let out = null;
    while (out === null) {
      const name = Object.keys(AT).find((key) => AT[key][0] === x && AT[key][1] === y);
      const open = name && OPEN[name === "d" ? "straight" : "elbow"][places[name]];
      if (!open?.includes(from) || wet.has(name)) out = `${x},${y}`;
      else {
        wet.add(name);
        const [dx, dy, next] = GO[open.find((side) => side !== from)];
        [x, y, from] = [x + dx, y + dy, next];
      }
    }
    assert.equal(state.flags.puzzle_join_a_wet === true, wet.has("a"));
    assert.equal(state.flags.puzzle_join_c_wet === true, wet.has("c"));
    assert.equal(state.flags.puzzle_join_solved === true, out === "2,1");
    // Where it runs out of a stone and no other takes it, a puddle shows on that side.
    assert.deepEqual([state.flags.puzzle_join_a_up === true, state.flags.puzzle_join_c_back === true], [out === "0,-1", out === "-1,1"]);
    assert.equal(wet.has("b"), false, "nothing ever reaches the stone without a use");
  }
});

test("finding the way that still runs: a wrong gate falls back, says why and changes nothing", () => {
  const start = newRun();
  for (const name of ["WEST", "MIDDLE"]) {
    const { state, events } = operate(start, `${WAYS}-${name}`);
    assert.deepEqual([state.puzzles, state.flags], [start.puzzles, start.flags]);
    const [refused] = events.filter(({ type }) => type === RULE_EVENT.PUZZLE_REJECTED);
    assert.deepEqual([refused.context.reason, refused.context.hint], ["fell_back", data.text.puzzles.fell_back]);
  }
  const right = operate(start, `${WAYS}-EAST`).state;
  assert.equal(right.events["TRIAL-PUZZLES-E-WAYS"].status, "completed");
  // Learned by entering the room, and shown by the key.
  const known = { ...beside(start, `${WAYS}-EAST`), flags: { ...start.flags, trial_puzzle_can_perceive: true } };
  assert.equal(getPerceivedPaths(step(known, createPerceiveIntent()).state, data).paths.length, 3);
  assert.equal(getPerceivedPaths(step({ ...known, flags: start.flags }, createPerceiveIntent()).state, data), null);
  // What is perceived agrees: only that way flows, before and after, and nobody has to perceive for it to open.
  const { paths } = data.areas[WAYS].waterways;
  for (const { flags } of [start, right]) {
    const shown = paths.filter((path) => (!path.showWhenFlag || flags[path.showWhenFlag]) && !flags[path.hideWhenFlag]);
    assert.deepEqual(shown.filter(({ end }) => end === "flows").map(({ points }) => points[0][0]), [710]);
    assert.equal(shown.length, 3);
  }
});

test("two nodes: 16 states, one steady for both; turning one up always takes from the other", () => {
  const all = explore([`${PAIR}-VALVE-WEST`, `${PAIR}-VALVE-EAST`]);
  assert.equal(all.length, 16);
  const solved = all.filter(({ state }) => state.events["TRIAL-PUZZLES-E-PAIR"]);
  assert.deepEqual(solved.map(({ state }) => state.puzzles["puzzle.trial-pair"]), [{ west: 2, east: 2 }]);
  const NAMES = ["empty", "low", "right", "over"];
  const levels = new Map(all.map(({ state }) => {
    const { west, east } = state.puzzles["puzzle.trial-pair"] ?? { west: 1, east: 0 };
    const shown = ["west", "east"].map((side) => NAMES.filter((name) => state.flags[`puzzle_pair_${side}_${name}`]));
    assert.ok(shown.every((names) => names.length === 1), "each node shows exactly one level");
    return [`${west}${east}`, shown.map(([name]) => NAMES.indexOf(name))];
  }));
  assert.deepEqual(levels.get("10"), [2, 0], "one is steady at the start, the other is not");
  // Two parts for its own node, one from the other; shown from empty to over.
  const shownAs = (parts) => Math.max(0, Math.min(3, parts));
  for (const [key, shown] of levels) {
    const [west, east] = [...key].map(Number);
    assert.deepEqual(shown, [shownAs(2 * west - east), shownAs(2 * east - west)], key);
  }
});

test("water level: the way over is open only when the water stands right, and is never opened or closed under the player", () => {
  const spots = { tunnel: { x: 370, y: 320 }, bridge: { x: 670, y: 220 } };
  const free = ({ flags }, { x, y }) => !isBodyBlocked(x, y, data.config.playerHalfSize, data.areas[LEVEL], flags);
  const at = (level) => ({ ...newRun(), puzzles: { "puzzle.trial-level": { level } }, flags: { [["puzzle_level_low", "puzzle_level_mid", "puzzle_level_high"][level]]: true } });
  assert.deepEqual([0, 1, 2].map((level) => [free(at(level), spots.tunnel), free(at(level), spots.bridge)]), [[true, false], [false, false], [false, true]]);

  // Standing on the last stair, still in reach of the wheel.
  const onStair = operate(at(0), `${LEVEL}-WHEEL-EAST`, { dx: -28, dy: -24 });
  assert.equal(onStair.state.puzzles["puzzle.trial-level"].level, 0);
  const refused = onStair.events.find(({ type }) => type === RULE_EVENT.PUZZLE_REJECTED);
  assert.equal(refused.context.reason, "in_the_way");
  assert.equal(refused.context.hint, data.text.puzzles.in_the_way);
  assert.equal(operate(at(0), `${LEVEL}-WHEEL-EAST`).state.puzzles["puzzle.trial-level"].level, 2);
});

test("water level: from every bank, at every level, the wheels there lead to the outlet and back", () => {
  // The three banks, and which wheel is on which; walking changes bank where the way is open.
  const ways = { 0: [["west", "middle"]], 1: [], 2: [["middle", "east"]] };
  const wheels = { west: `${LEVEL}-WHEEL-WEST`, middle: `${LEVEL}-WHEEL-EAST` };
  const turn = (level, targetId) => {
    const flag = ["puzzle_level_low", "puzzle_level_mid", "puzzle_level_high"][level];
    return operate({ ...newRun(), puzzles: { "puzzle.trial-level": { level } }, flags: { [flag]: true } }, targetId).state.puzzles["puzzle.trial-level"].level;
  };
  const reach = (start) => {
    const seen = new Map([[start, 0]]);
    for (const [key, steps] of seen) {
      const [bank, level] = key.split(" ");
      const next = ways[level].filter((way) => way.includes(bank)).map(([a, b]) => `${bank === a ? b : a} ${level}`);
      if (wheels[bank]) next.push(`${bank} ${turn(Number(level), wheels[bank])}`);
      for (const one of next) if (!seen.has(one)) seen.set(one, steps + 1);
    }
    return seen;
  };
  const all = reach("west 1");
  assert.ok(![...all.keys()].includes("east 1") && ![...all.keys()].includes("east 0"));
  // Four, and the outlet itself is the fifth.
  assert.equal(all.get("east 2"), 4);
  for (const key of all.keys()) {
    const from = reach(key);
    assert.ok(from.has("east 2") && from.has("west 1"), `stuck at ${key}`);
  }
});

test("the water level still answers after the outlet was reached, so that the player can walk back", () => {
  const done = { ...newRun(), puzzles: { "puzzle.trial-level": { level: 2 } }, events: { "TRIAL-PUZZLES-E-LEVEL": { status: "completed" } }, flags: { puzzle_level_high: true, trial_puzzle_level_done: true } };
  assert.equal(operate(done, `${LEVEL}-WHEEL-EAST`).state.puzzles["puzzle.trial-level"].level, 1);
  assert.deepEqual(typesOf(operate(done, `${LEVEL}-RESET`)), [RULE_EVENT.INTERACTION_REJECTED]);
});

test("the autopilot solves every room and ends the trial", () => {
  let state = newRun();
  for (let i = 0; i < 20000 && state.autopilot.phase !== "completed"; i += 1) {
    const result = stepGame(deepFreeze(state), planAutopilot(state, data), data);
    state = result.state;
    assert.notEqual(state.autopilot.phase, "stuck", state.autopilot.stuckReason);
    if (!typesOf(result).includes(RULE_EVENT.CHECKPOINT_REACHED)) continue;
    // A save of a solved room reads back as it was.
    assert.deepEqual(readSaveText(saveToText(serializeSave(state, META)), data).state, structuredClone(state));
  }
  assert.deepEqual(Object.keys(state.events).sort(), Object.keys(data.events).sort());
  assert.equal(state.progress.objectiveId, "TRIAL-PUZZLES-OBJ-DONE");
});

test("an operate step that never gets there ends the autopilot's run with the reason", () => {
  const broken = structuredClone(data);
  broken.autopilotPlans["TRIAL-PUZZLES-P-SPLIT"].steps[1].to = 7;
  let state = newRun();
  for (let i = 0; i < 3000 && state.autopilot.phase !== "stuck"; i += 1) ({ state } = stepGame(deepFreeze(state), planAutopilot(state, broken), broken));
  assert.match(state.autopilot.stuckReason, /^puzzle_not_moving:/);
});

test("a save keeps the parts; the water follows them, whatever the save says about it", () => {
  let { state } = operate(newRun(), `${SPLIT}-GATE`);
  state = { ...state, player: { ...state.player, x: 40, y: 402 } };
  const text = saveToText(serializeSave(state, META));
  assert.deepEqual(readSaveText(text, data).state, structuredClone(state));
  const forged = JSON.parse(text);
  forged.state.flags = { puzzle_split_solved: true, puzzle_level_high: true };
  assert.deepEqual(readSaveText(JSON.stringify(forged), data).state.flags, { ...state.flags });
  // Solved by its parts, but its event is missing, or the other way round.
  const solved = JSON.parse(text);
  solved.state.puzzles["puzzle.trial-split"] = { gate: 1, west: 1, east: 1 };
  assert.throws(() => readSaveText(JSON.stringify(solved), data), { code: "save.story_inconsistent" });
  const unsolved = JSON.parse(text);
  unsolved.state.events["TRIAL-PUZZLES-E-SPLIT"] = { status: "completed" };
  unsolved.state.flags.trial_puzzle_split_done = true;
  assert.throws(() => readSaveText(JSON.stringify(unsolved), data), { code: "save.story_inconsistent" });
});

test("a position under water is refused in a save", () => {
  const state = { ...beside(newRun(), `${LEVEL}-WHEEL-WEST`), puzzles: { "puzzle.trial-level": { level: 0 } } };
  const save = JSON.parse(saveToText(serializeSave({ ...state, progress: { ...state.progress, checkpointId: "TRIAL-PUZZLES-CP05", objectiveId: "TRIAL-PUZZLES-OBJ-LEVEL" }, autopilot: { ...state.autopilot, planId: "TRIAL-PUZZLES-P-LEVEL", routeId: "TRIAL-PUZZLES-R-LEVEL-1" } }, META)));
  Object.assign(save.state.player, { x: 370, y: 320 });
  Object.assign(save.state, { events: { "TRIAL-PUZZLES-E-LEARN": { status: "completed" } }, flags: { trial_puzzle_can_perceive: true } });
  assert.equal(readSaveText(JSON.stringify(save), data).state.flags.puzzle_level_low, true);
  save.state.puzzles["puzzle.trial-level"].level = 2;
  save.state.flags.puzzle_level_low = true;
  assert.throws(() => readSaveText(JSON.stringify(save), data), { code: "save.position_blocked" });
});

test("every part has a picture, and its place is told by marker", () => {
  for (const area of Object.values(data.areas)) {
    for (const item of [...area.decor, ...area.obstacles]) assert.ok(item.look === undefined || Object.hasOwn(LOOKS, item.look), item.look);
    for (const marker of area.markers) if (marker.kind === "puzzle") assert.ok(Object.hasOwn(PUZZLE_PARTS, marker.look), marker.look);
  }
  const { state } = operate(newRun(), `${SPLIT}-GATE`);
  const parts = getPuzzleParts(state, data);
  assert.deepEqual(parts.get(`${SPLIT}-GATE`), { key: "puzzle.trial-split/gate", position: 1, positions: 3 });
  assert.equal(parts.has(`${LEVEL}-WHEEL-WEST`), false);
});

test("the stones are drawn open to the sides the rules mean", () => {
  // Follows the turned shapes back to the four middles of the stone's edges.
  const isOpen = (look, position) => {
    let angle = 0;
    const cuts = [];
    let color = "";
    const context = new Proxy({}, {
      get: (_, name) => (...args) => {
        if (name === "rotate") angle = args[0];
        if (name === "fillRect" && color === "#4f9fc4") cuts.push(args);
      },
      set: (_, name, value) => { if (name === "fillStyle") color = value; return true; },
    });
    PUZZLE_PARTS[look](context, position, 4, { wet: true, falling: null });
    return Object.entries({ n: [0, -27], e: [27, 0], s: [0, 27], w: [-27, 0] }).filter(([, [x, y]]) => {
      const [u, v] = [x * Math.cos(angle) + y * Math.sin(angle), y * Math.cos(angle) - x * Math.sin(angle)];
      return cuts.some(([left, top, w, h]) => u >= left && u <= left + w && v >= top && v <= top + h);
    }).map(([side]) => side).join("");
  };
  assert.deepEqual([0, 1, 2, 3].map((position) => isOpen("elbow", position)), ["ne", "es", "sw", "nw"]);
  assert.deepEqual([0, 1].map((position) => isOpen("straight", position)), ["ns", "ew"]);
});

test("a gate that falls back is seen coming up and going down again, also when pressed again and again", () => {
  let now = 0;
  const layer = createPuzzleLayer(() => now);
  const press = () => layer.handleEvents([{ type: RULE_EVENT.PUZZLE_REJECTED, context: { reason: "fell_back", puzzleId: "p", partId: "a" } }]);
  const top = () => {
    const ys = [];
    const context = new Proxy({}, { get: (_, name) => (...args) => { if (name === "fillRect") ys.push(args[1]); }, set: () => true });
    layer.drawPart(context, { x: 0, y: 0, look: "sluice" }, { key: "p/a", position: 0, positions: 2 }, now);
    return ys.at(-1);
  };
  const rest = top();
  press();
  const seen = [];
  for (; now < 1000; now += 50) {
    if (now % 200 === 0) press();
    seen.push(top());
  }
  assert.ok(Math.min(...seen) < rest - 10);
  assert.equal(seen.at(-1), rest);
});

test("a part is seen moving from where it was to where it is, also back to a lower position", () => {
  const draw = (look, from, to, at) => {
    let now = 0;
    const layer = createPuzzleLayer(() => now);
    layer.handleEvents([{ type: RULE_EVENT.PUZZLE_MOVED, context: { puzzleId: "p", partId: "a", from, to } }]);
    now = at;
    const heights = [];
    const context = new Proxy({}, { get: (_, name) => (...args) => { if (name === "fillRect") heights.push(args[1]); }, set: () => true });
    layer.drawPart(context, { x: 0, y: 0, look }, { key: "p/a", position: to, positions: look === "board" ? 2 : 3 }, now);
    return heights;
  };
  // The board's bar (drawn last): beside the leak at 0, in it at 1.
  const bar = (from, to, at) => draw("board", from, to, at).at(-1);
  const [away, closed] = [bar(1, 0, 1000), bar(0, 1, 1000)];
  assert.ok(away < closed);
  for (const [from, to] of [[0, 1], [1, 0]]) {
    const seen = [0, 60, 140, 220, 1000].map((at) => bar(from, to, at));
    assert.equal(seen[0], from ? closed : away);
    assert.ok(seen.every((y, i) => i === 0 || (to ? y >= seen[i - 1] : y <= seen[i - 1])), String(seen));
  }
});

test("the data checks find puzzles that cannot work", () => {
  const wrong = [
    [/nothing moves part west/, (d) => { delete d.interactables[`${SPLIT}-BOARD-WEST`]; }],
    [/nothing puts it back/, (d) => { delete d.interactables[`${SPLIT}-RESET`]; }],
    [/is not a flag of a puzzle here/, (d) => { d.areas[JOIN].markers[0].wetWhenFlag = "puzzle_none"; }],
    [/nothing puts it back/, (d) => { delete d.puzzles["puzzle.trial-ways"].parts.west.fallsBack; }],
    [/cannot be solved/, (d) => { d.puzzles["puzzle.trial-split"].flags.at(-1).when[0].flagsNot = ["puzzle_split_left_net_2"]; }],
    [/is solved from the start/, (d) => { d.puzzles["puzzle.trial-split"].flags.at(-1).when.push({ at: { gate: [0] } }); }],
    [/a start among them/, (d) => { d.puzzles["puzzle.trial-level"].parts.level.start = 3; }],
    [/a flag not worked out before it/, (d) => { d.puzzles["puzzle.trial-split"].flags.reverse(); }],
    [/a sum without a limit/, (d) => { d.puzzles["puzzle.trial-split"].flags[0].when = [{ sum: { gate: 1 } }]; }],
    [/cycle must name/, (d) => { d.interactables[`${LEVEL}-WHEEL-WEST`].cycle = [1, 5]; }],
    [/belongs to more than one/, (d) => { d.events["TRIAL-PUZZLES-E-SPLIT"].onComplete.setFlags.push("puzzle_level_low"); }],
    [/can go out again/, (d) => { d.areas[SPLIT].exits[0].requiresFlags = ["puzzle_split_solved"]; }],
    [/without solvedWhen it needs/, (d) => { delete d.puzzles["puzzle.trial-split"].solvedWhen; }],
    [/crosses level-pool-west-way before/, (d) => { d.autopilotPlans["TRIAL-PUZZLES-P-LEVEL"].steps[1].to = 1; }],
    [/keepsMoving is only for/, (d) => { d.puzzles["puzzle.trial-split"].keepsMoving = true; }],
    [/not its puzzle event in the same area/, (d) => { d.events["TRIAL-PUZZLES-E-SPLIT"].areaId = LEVEL; }],
    [/needs an operate step/, (d) => { Object.assign(d.autopilotPlans["TRIAL-PUZZLES-P-SPLIT"].steps[1], { kind: "interact", to: undefined }); }],
    [/falls back to something else/, (d) => { d.puzzles["puzzle.trial-ways"].parts.west.start = 1; }],
    [/falls back to something else/, (d) => { d.puzzles["puzzle.trial-ways"].parts.west.fallsBack = "no"; }],
    [/needs a look/, (d) => { delete d.areas[JOIN].markers[0].look; }],
    [/unknown field keepMoving/, (d) => { d.puzzles["puzzle.trial-level"].keepMoving = true; }],
    [/can only require known flags/, (d) => { d.events["TRIAL-PUZZLES-E-SPLIT"].requires = {}; }],
    [/can only require known flags/, (d) => { d.events["TRIAL-PUZZLES-E-SPLIT"].requires = { flags: ["trial_puzzle_join_done"] }; }],
    [/not linked to it/, (d) => { d.events.OTHER = { ...d.events["TRIAL-PUZZLES-E-SPLIT"], id: "OTHER" }; }],
    ...[{ sum: { gate: 1 }, min: NaN }, { at: {} }, { sum: {}, min: 1 }, { flags: [] }, { at: { gate: [0] }, plus: 1 }, { sum: { gate: 1 }, min: 3, max: 1 }].map((condition) => (
      [/unknown or empty part/, (d) => { d.puzzles["puzzle.trial-split"].flags[0].when = [condition]; }]
    )),
    ...[(p) => { p.parts.gate = null; }, (p) => { p.flags = {}; }, (p) => { p.flags[0].when = { at: {} }; }, (p) => { p.flags[0].when = [null]; }, (p) => { p.flags[0].when = [{ flags: 3 }]; }, (p) => { p.flags[0].when = [{ at: null }]; }].map((change) => (
      [/are not written as/, (d) => change(d.puzzles["puzzle.trial-split"])]
    )),
    [/puzzle constructor is missing/, (d) => { d.interactables[`${SPLIT}-GATE`].puzzleId = "constructor"; }],
    [/marker .* is missing/, (d) => { d.areas[SPLIT].markers.shift(); }],
    [/cannot be brought to 2/, (d) => { d.autopilotPlans["TRIAL-PUZZLES-P-LEVEL"].steps[1].to = 2; }],
  ];
  for (const [message, change] of wrong) {
    const copy = structuredClone(data);
    change(copy);
    // Checked where parts are missing too: a problem is told, never thrown as another error.
    assert.throws(() => validateGameData(copy), (error) => error.code === "data.invalid" && message.test(error.message), String(message));
  }
  assert.doesNotThrow(() => validateGameData(data));
});

test("walking in the rooms with a move and an operation in the same step keeps the player out of the water", () => {
  let state = beside({ ...newRun(), puzzles: { "puzzle.trial-level": { level: 0 } }, flags: { puzzle_level_low: true } }, `${LEVEL}-WHEEL-WEST`, { dx: 14, dy: -34 });
  for (let i = 0; i < 40; i += 1) {
    ({ state } = step(state, createMoveIntent(1, 0), createInteractIntent()));
    assert.equal(isBodyBlocked(state.player.x, state.player.y, data.config.playerHalfSize, data.areas[LEVEL], state.flags), false);
  }
});
