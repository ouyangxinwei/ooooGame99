// 0206 on: the second half of chapter 4, from the control room, by hand and from older saves.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { getActiveDialogue, getInteractionPrompt } from "../../game/rules/queries.js";
import { createInteractIntent } from "../../game/rules/intents.js";
import { getPerceivedPaths, perceive } from "../../game/rules/perception.js";
import { getPuzzleParts, isDecorShown } from "../../game/rules/queries.js";
import { validateGameData } from "../../game/rules/data-check.js";
import { withChanges } from "../fixtures/game-data.js";
import { withPuzzleFlags } from "../../game/rules/puzzles.js";
import { isBodyBlocked } from "../../game/rules/movement.js";
import { planAutopilot } from "../../game/input/autopilot.js";
import { stepGame } from "../../game/rules/step.js";
import { readSaveText } from "../../game/save/save-codec.js";
import { createPlayerFrom, data, newController, runToEnd, standIn } from "../fixtures/playthrough.js";

/** Every save of chapter 4's demo, written by the version that ended before the control room. */
const OLD_SAVES = JSON.parse(readFileSync(new URL("../fixtures/saves/v4-ch04-0.1.83.json", import.meta.url), "utf8")).map((save) => JSON.stringify(save));
const load = (text) => {
  const controller = newController();
  assert.equal(controller.importSave(text).ok, true);
  return controller;
};
/** The state at the end of the works: the lock is open. */
const start = (() => {
  const controller = load(OLD_SAVES.at(-1));
  controller.resume();
  for (let i = 0; i < 20000 && controller.getSnapshot().state.progress.areaId !== "CH04-A04"; i += 1) controller.advance(1000 / 60);
  return controller.getSnapshot().state;
})();
/** Standing before the guardian's hall, with its own plan to follow. */
const BEFORE_GUARDIAN = (() => {
  const controller = load(OLD_SAVES.at(-1));
  controller.resume();
  for (let i = 0; i < 30000 && controller.getSnapshot().save?.checkpointId !== "CH04-CP05"; i += 1) controller.advance(1000 / 60);
  return controller.exportSave().text;
})();
const newState = (weaponId, level) => {
  const { state } = readSaveText(BEFORE_GUARDIAN, data);
  const build = { ...state.player.build, weaponId, weaponLevels: level > 1 ? { [weaponId]: level } : {} };
  return { ...state, player: { ...state.player, build, items: { ...state.player.items, [weaponId]: 1 } } };
};
const done = (state, events, flags) => ({
  ...state,
  events: { ...state.events, ...Object.fromEntries(events.map((id) => [`CH04-${id}`, { status: "completed" }])) },
  flags: { ...state.flags, ...Object.fromEntries(flags.map((id) => [`ch04_${id}`, true])) },
});
const inControlRoom = (position = { x: 50, y: 300 }) => createPlayerFrom(standIn("CH04-A04", position, {})(start));
const inHall = (position, stopped = false) => {
  const state = standIn("CH04-A05", position, { stage: "ch04_guardian", objectiveId: stopped ? "CH04-OBJ-RETURN" : "CH04-OBJ-GUARDIAN" })(done(start, ["E008"], ["plan_seen"]));
  return createPlayerFrom(stopped ? done(state, ["E009"], ["guardian_stopped"]) : state);
};

test("every save made before the control room was there plays on, now into it and past the guardian", () => {
  for (const text of OLD_SAVES) {
    const controller = load(text);
    controller.resume();
    const end = runToEnd(controller);
    assert.equal(end.flags.ch04_guardian_stopped, true);
    assert.equal(newController().importSave(controller.exportSave().text).ok, true);
  }
});

test("the control room by hand: the way down waits for the console, the way on is locked, the record comes after", () => {
  const player = inControlRoom();
  player.walk([480, 340], [480, 470]);
  assert.deepEqual([player.said, player.state.player.y < 480], [["先看看控制台上的方案。"], true]);
  player.said.length = 0;
  player.walk([480, 340], [172, 396]);
  player.interact();
  assert.equal(player.state.events["CH04-E030"], undefined, "what is on his desk only after he has spoken");
  player.walk([890, 330], [890, 300]);
  player.interact();
  assert.deepEqual(player.said, ["门锁着，守卫不让任何人过去。"]);
  // The console can be read from where Theron stands as well.
  player.walk([540, 330]);
  assert.equal(getInteractionPrompt(player.state, data)?.targetId, "CH04-A04-CONSOLE");
  player.send(createInteractIntent());
  assert.equal(getActiveDialogue(player.state, data).text, "你来了。我没有让人拦你。");
  player.interact();
  assert.deepEqual([player.state.flags.ch04_plan_seen, player.state.progress.objectiveId, player.state.progress.quests["CH04-Q002"]], [true, "CH04-OBJ-GUARDIAN", "active"]);
  player.walk([480, 340], [172, 396]);
  player.interact();
  assert.equal(player.state.events["CH04-E030"].status, "completed");
  player.walk([480, 340], [480, 530]);
  assert.deepEqual([player.state.progress.areaId, player.state.progress.stage, player.state.progress.objectiveId], ["CH04-A05", "ch04_guardian", "CH04-OBJ-GUARDIAN"]);
  // One may turn back before the fight, and all the way to the camp.
  player.walk([480, 8]);
  assert.equal(player.state.progress.areaId, "CH04-A04");
  player.walk([480, 340], [10, 300]);
  player.walk([866, 300], [10, 300]);
  assert.deepEqual([player.state.progress.areaId, player.state.progress.objectiveId], ["CH04-A02", "CH04-OBJ-GUARDIAN"]);
  player.walk([600, 470], [600, 530]);
  assert.deepEqual([player.state.progress.areaId, player.state.player.y < 480], ["CH04-A02", true], "the door in the south opens from the other side");
});

test("the demo beats the guardian unhurt with either weapon, as it is and at level 2", () => {
  for (const weaponId of Object.keys(data.weapons)) for (const level of [1, 2]) {
    let state = newState(weaponId, level);
    for (let i = 0; i < 8000 && !state.flags.ch04_guardian_stopped; i += 1) {
      const plan = planAutopilot(state, data);
      assert.notEqual(plan.autopilot.phase, "stuck", `${weaponId} ${level}: ${plan.autopilot.stuckReason}`);
      const result = stepGame(state, plan, data);
      state = result.state;
      assert.equal(result.events.some(({ type, context }) => type === "combat.hit" && context.target === "player"), false, `${weaponId} ${level}: hit`);
    }
    assert.equal(state.flags.ch04_guardian_stopped, true, `${weaponId} ${level}`);
  }
});

test("the hall while the guardian is awake: no way out, by the passage or the side door", () => {
  const before = inHall({ x: 480, y: 134 });
  before.walk([150, 136], [150, 176], [110, 180], [108, 310]);
  assert.equal(before.state.world.encounter ?? null, null);
  before.interact();
  assert.deepEqual([before.said, before.state.flags.ch04_shortcut_open], [["守卫还在动，出不去。"], undefined]);
  const during = inHall({ x: 480, y: 150 });
  during.walk([480, 172]);
  assert.equal(during.state.world.encounter?.id, "CH04-ENC-CORE-GUARDIAN");
  during.walk([480, 8]);
  assert.deepEqual([during.said, during.state.progress.areaId], [["石环转了起来。它不许任何人改动指令。", "守卫还在动，出不去。"], "CH04-A05"]);
  for (const [from, to] of [[{ x: 170, y: 136 }, [170, 180]], [{ x: 110, y: 440 }, [170, 440]], [{ x: 800, y: 300 }, [750, 300]]]) {
    const other = inHall(from);
    other.walk(to);
    assert.equal(other.state.world.encounter?.id, "CH04-ENC-CORE-GUARDIAN", JSON.stringify(from));
  }
});

test("afterwards: the side door leads straight to the camp and back, the control room fills with people", () => {
  const player = inHall({ x: 480, y: 200 }, true);
  assert.equal(player.state.world.encounter ?? null, null);
  // Over the rings on the floor and past the pillar.
  const area = data.areas["CH04-A05"];
  for (const { x, y } of [{ x: 420, y: 220 }, { x: 610, y: 400 }, { x: 690, y: 250 }]) assert.equal(isBodyBlocked(x, y, data.config.playerHalfSize, area, player.state.flags), false);
  player.walk([108, 310]);
  player.interact();
  assert.equal(player.state.flags.ch04_shortcut_open, true);
  player.walk([8, 310]);
  assert.deepEqual([player.state.progress.areaId, player.state.progress.objectiveId], ["CH04-A02", "CH04-OBJ-RETURN"]);
  player.walk([600, 440], [600, 530]);
  assert.equal(player.state.progress.areaId, "CH04-A05");
  player.walk([480, 310], [480, 8]);
  assert.equal(player.state.progress.areaId, "CH04-A04");
  assert.equal(player.state.progress.objectiveId, "CH04-OBJ-RETURN");
  const room = data.areas["CH04-A04"];
  const carried = (flags) => [...room.decor, ...room.markers].filter((item) => item.showWhenFlag === "ch04_guardian_stopped" && item.label === "" && isDecorShown(item, flags)).length;
  assert.deepEqual([carried({}), carried(player.state.flags)], [0, 4]);
  player.said.length = 0;
  player.walk([480, 340], [890, 330], [890, 300]);
  player.interact();
  assert.deepEqual(player.said, ["不能就这样走开。先停下核心。"]);
});

test("perception: beside the pillar nothing moves, and in the control room the water stands", () => {
  for (const [player, at] of [[inHall({ x: 480, y: 134 }), "CH04-A05"], [inControlRoom(), "CH04-A04"]]) {
    const { world } = perceive({ story: player.state, world: player.state.world, player: player.state.player }, data);
    const { paths } = getPerceivedPaths({ ...player.state, world }, data);
    assert.ok(paths.length > 0, at);
    assert.ok(paths.every(({ end }) => end === "still"), at);
  }
  const { x, y } = data.encounters["CH04-ENC-CORE-GUARDIAN"].enemies[0];
  for (const { points } of data.areas["CH04-A05"].waterways.paths) for (const [px, py] of points) assert.ok(Math.hypot(px - x, py - y) > 200);
});

const STAND = { SETTLEMENT: [300, 190], FARM: [456, 92], CITY: [690, 190], RETURN: [636, 246], RESET: [340, 282] };
/** Ways round the pool. */
const WAY = { SETTLEMENT: [[340, 300]], FARM: [[340, 300], [340, 100]], CITY: [[620, 320], [620, 200]], RETURN: [[620, 320]], RESET: [[340, 320]] };
/** The guardian has stopped and the player is back before the console. */
const beforeTheron = () => createPlayerFrom(standIn("CH04-A04", { x: 480, y: 436 }, { stage: "ch04_guardian", objectiveId: "CH04-OBJ-RETURN" })(done(start, ["E008", "E009"], ["plan_seen", "guardian_stopped"])));
const operator = (player) => {
  const use = (name, times = 1) => {
    player.walk(...WAY[name], STAND[name]);
    for (let i = 0; i < times; i += 1) player.interact();
    player.walk(...[...WAY[name]].reverse(), [480, 330]);
  };
  const talk = () => { player.walk([530, 326]); player.interact(); player.walk([480, 330]); };
  return { use, talk, places: () => player.state.puzzles["puzzle.ch04-core"] };
};
const LINES = { solved: "启动环转得越来越慢，停住了。聚落和农地的水位管没有动，城市的那一根也没有掉下去。", shut: "维恩：城市的水断了。那一晚，就是这样。" };

test("the start, all 24 ways: the pool follows the design's numbers and only one way leaves nobody without water", () => {
  const solved = [];
  for (const settlement of [0, 1]) for (const farm of [0, 1]) for (const city of [0, 1]) for (const back of [0, 1, 2]) {
    const on = withPuzzleFlags({}, { "puzzle.ch04-core": { settlement, farm, city, return: back } }, data, "CH04");
    const net = settlement + farm + city - back;
    const where = JSON.stringify({ settlement, farm, city, back });
    assert.deepEqual([on.ch04_core_rising === true, on.ch04_core_level === true, on.ch04_core_falling === true], [net > 0, net === 0, net < 0], where);
    assert.deepEqual([on.ch04_core_city_fed === true, on.ch04_core_all_shut === true], [city === 1 && back > 0, settlement + farm + city === 0], where);
    if (on.ch04_core_balanced) solved.push([settlement, farm, city, back]);
  }
  assert.deepEqual(solved, [[0, 0, 1, 1]]);
});

test("the gates before their time: locked with the guardian awake, waiting for Theron after it, and seen shut", () => {
  const early = inControlRoom({ x: 340, y: 300 });
  const seen = (player) => ["SETTLEMENT", "FARM", "CITY", "RETURN"].map((name) => getPuzzleParts(player.state, data).get(`CH04-A04-${name}`).position);
  for (const name of ["SETTLEMENT", "RETURN", "RESET"]) {
    early.said.length = 0;
    operator(early).use(name);
    assert.deepEqual(early.said, ["设施都锁着，转不动。"], name);
  }
  const player = beforeTheron();
  const { use, talk } = operator(player);
  use("CITY");
  assert.deepEqual([player.said, player.state.puzzles["puzzle.ch04-core"], seen(player)], [["瑟恩在等你。先和瑟恩谈谈。"], undefined, [0, 0, 0, 0]]);
  player.walk(...WAY.CITY, STAND.CITY);
  assert.equal(getInteractionPrompt(player.state, data).action, "打开闸门", "it says what the picture shows");
  player.walk(...[...WAY.CITY].reverse(), [480, 330]);
  // With the guardian stopped the console has nothing new to say; he has.
  player.walk([480, 322]);
  assert.equal(getInteractionPrompt(player.state, data), null);
  talk();
  assert.deepEqual([player.state.flags.ch04_core_started, player.state.progress.objectiveId, player.state.progress.quests["CH04-Q003"], seen(player)], [true, "CH04-OBJ-STOP", "active", [1, 1, 1, 0]]);
});

test("the demo solves the start from every way it can be left in", () => {
  const begun = done(start, ["E008", "E009", "E010"], ["plan_seen", "guardian_stopped", "core_started"]);
  for (let index = 0; index < 24; index += 1) {
    const [settlement, farm, city, back] = [index & 1, (index >> 1) & 1, (index >> 2) & 1, index >> 3];
    if (!settlement && !farm && city && back === 1) continue;
    const puzzles = { ...begun.puzzles, "puzzle.ch04-core": { settlement, farm, city, return: back } };
    let state = { ...begun, puzzles, flags: withPuzzleFlags(begun.flags, puzzles, data, "CH04"), progress: { ...begun.progress, areaId: "CH04-A04", enteredAreaId: "CH04-A04", stage: "ch04_guardian" }, player: { ...begun.player, x: 480, y: 436 }, world: { encounter: null } };
    state = { ...state, autopilot: { ...state.autopilot, planId: "CH04-A04-RETURN-PLAN", stepIndex: 0, routeId: "CH04-A04-R03", waypointIndex: 0, bestDistance: null, stallSteps: 0, actionSent: false, waitSteps: 0, seenLineIndex: null, phase: "running" } };
    for (let i = 0; i < 6000 && !state.flags.ch04_after_talked; i += 1) {
      const plan = planAutopilot(state, data);
      assert.notEqual(plan.autopilot.phase, "stuck", `${[settlement, farm, city, back]}: ${plan.autopilot.stuckReason}`);
      state = stepGame(state, plan, data).state;
    }
    assert.equal(state.flags.ch04_after_talked, true, String([settlement, farm, city, back]));
  }
});

test("the start by hand: all shut is told every time and does no harm, back to the start, solved in another order", () => {
  const player = beforeTheron();
  const { use, talk, places } = operator(player);
  talk();
  player.said.length = 0;
  use("SETTLEMENT");
  use("FARM");
  assert.deepEqual(player.said, []);
  use("CITY");
  assert.deepEqual(player.said, [LINES.shut]);
  use("RETURN");
  assert.equal(player.said.length, 1, "still shut: it is said when the last one closes");
  use("CITY");
  assert.deepEqual([player.state.flags.ch04_core_stopped, player.said.at(-1)], [true, LINES.solved], "opened again, that is the answer");
  const other = beforeTheron();
  const second = operator(other);
  second.talk();
  other.said.length = 0;
  for (const name of ["CITY", "SETTLEMENT", "FARM", "CITY", "CITY"]) second.use(name);
  assert.deepEqual(other.said, [LINES.shut, LINES.shut]);
  second.use("RETURN", 2);
  second.use("RESET");
  assert.deepEqual(second.places(), { settlement: 1, farm: 1, city: 1, return: 0 });
  // Nobody has to stay: one can go and come back with the ring turning.
  other.walk([480, 330], [10, 300]);
  other.walk([866, 300], [946, 300]);
  assert.deepEqual([other.state.progress.areaId, other.state.progress.objectiveId], ["CH04-A04", "CH04-OBJ-STOP"]);
  other.walk([480, 330]);
  second.use("RETURN");
  second.use("FARM");
  second.use("SETTLEMENT");
  assert.equal(other.state.flags.ch04_core_stopped, true);
  // Found, it stays, and the way on waits for one more talk.
  for (const name of ["SETTLEMENT", "CITY", "RETURN", "RESET"]) use(name);
  assert.deepEqual(places(), { settlement: 0, farm: 0, city: 1, return: 1 });
  player.said.length = 0;
  player.walk([890, 326], [890, 300]);
  player.interact();
  player.walk([890, 326], [480, 330]);
  assert.equal(player.state.progress.objectiveId, "CH04-OBJ-AFTER");
  talk();
  assert.deepEqual([player.state.flags.ch04_after_talked, player.state.progress.objectiveId, player.state.progress.quests["CH04-Q003"]], [true, "CH04-OBJ-CONFLUENCE", "completed"]);
  player.walk([890, 326], [890, 300]);
  assert.deepEqual(player.said, ["先和瑟恩谈谈。"]);
  // Open now, and back again: the way on is no way out of the chapter.
  player.walk([950, 300]);
  assert.deepEqual([player.state.progress.areaId, player.state.progress.stage], ["CH04-A06", "ch04_confluence"]);
  player.walk([10, 360]);
  assert.deepEqual([player.state.progress.areaId, player.state.progress.stage, player.state.progress.objectiveId], ["CH04-A04", "ch04_confluence", "CH04-OBJ-CONFLUENCE"]);
  player.walk([890, 300], [890, 326]);
  // The people of the camp talk about what comes now.
  player.walk([480, 330], [10, 300]);
  player.walk([866, 300], [10, 300]);
  player.walk([680, 300], [680, 280]);
  player.send(createInteractIntent());
  assert.equal(getActiveDialogue(player.state, data).text, "有人想走，有人想留下学修节点。我们还在商量。");
});

test("what is seen of it: one pool, one ring, one level in every gauge at any time; the water perceived goes to the middle", () => {
  const area = data.areas["CH04-A04"];
  const states = [{}, { ch04_plan_seen: true, ch04_guardian_stopped: true }].map((flags) => [flags, {}]);
  for (const settlement of [0, 1]) for (const farm of [0, 1]) for (const city of [0, 1]) for (const back of [0, 1, 2]) states.push([{ ch04_core_started: true }, { settlement, farm, city, return: back }]);
  states.push([{ ch04_core_started: true, ch04_core_stopped: true }, { settlement: 0, farm: 0, city: 1, return: 1 }]);
  const gaugeOf = (shown, x) => shown.filter((item) => item.kind === "gaugeWater" && item.x === x + 12).map(({ h }) => Math.round(h));
  for (const [flags, places] of states) {
    const on = withPuzzleFlags(flags, { "puzzle.ch04-core": { settlement: 1, farm: 1, city: 1, return: 0, ...places } }, data, "CH04");
    const shown = area.decor.filter((item) => isDecorShown(item, on));
    const where = JSON.stringify([flags, places]);
    assert.deepEqual([shown.filter(({ kind }) => kind === "basinWater").length, shown.filter(({ kind }) => kind === "startRing").length], [1, 1], where);
    const cityDry = flags.ch04_core_started && places.city === 0;
    assert.deepEqual([gaugeOf(shown, 190).length, gaugeOf(shown, 520).length, gaugeOf(shown, 760).length], [1, 1, cityDry ? 0 : 1], where);
    const paths = area.waterways.paths.filter((path) => isDecorShown(path, on));
    assert.equal(paths.length, 3, where);
    if (!flags.ch04_core_started) {
      assert.ok(paths.every(({ end }) => end === "still"), where);
      assert.equal(shown.some(({ kind }) => kind === "water"), false, "nothing runs before the ring is turned");
    } else {
      assert.equal(paths.filter(({ end }) => end === "swirls").length, places.settlement + places.farm + (places.city && !places.return ? 1 : 0), where);
      assert.deepEqual(gaugeOf(shown, 190)[0] < 15, places.settlement === 1, where);
    }
  }
});

test("the check finds a line or a look of a puzzle that cannot work", () => {
  const problems = (change) => { try { validateGameData(withChanges(change)); return ""; } catch (error) { return error.message; } };
  const core = (copy) => copy.puzzles["puzzle.ch04-core"];
  assert.match(problems((copy) => { core(copy).saysWhen = { ch04_core_started: "CH04-DLG-006" }; }), /saysWhen ch04_core_started needs a flag of its own/);
  assert.match(problems((copy) => { core(copy).saysWhen = { ch04_core_all_shut: "CH04-DLG-999" }; }), /saysWhen ch04_core_all_shut needs/);
  assert.match(problems((copy) => { core(copy).seenBefore.flag = "ch04_plan_seen"; }), /seenBefore needs a flag its event asks for/);
  assert.match(problems((copy) => { core(copy).seenBefore.places = { city: 2 }; }), /seenBefore needs/);
});
