// Longer than 400 lines on purpose (standard 3.3): one chapter from start to end.
// 0186: from the end of chapter 1 into chapter 2, and chapter 2's demo from there.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { createController } from "../../game/app/controller.js";
import { createSaveStore } from "../../game/app/save-store.js";
import { AUTOPILOT_PHASE, STEP_MS } from "../../game/rules/constants.js";
import { validateGameData } from "../../game/rules/data-check.js";
import { createAdvanceDialogueIntent, createAnswerIntent, createInteractIntent, createMoveIntent, createNextChapterIntent } from "../../game/rules/intents.js";
import { withPuzzleFlags } from "../../game/rules/puzzles.js";
import { getActiveDialogue, getInteractionPrompt, getNextChapter, isDecorShown } from "../../game/rules/queries.js";
import { createInitialState } from "../../game/rules/state.js";
import { stepGame } from "../../game/rules/step.js";
import { getMapView } from "../../game/rules/world-map.js";
import { createStoryOverlay } from "../../game/ui/story-overlay.js";
import { createFakeDocument, findButton } from "../fixtures/fake-dom.js";
import { createFakeStorage, createRecordingLogger, loadGameData, withChanges } from "../fixtures/game-data.js";

const data = loadGameData();
const OLD_END = readFileSync(new URL("../fixtures/saves/v3-ch01-cp11-before-0167.json", import.meta.url), "utf8");

function newController(more = {}) {
  return createController({ data, checkpointId: "CH01-CP01", seed: 1, logger: createRecordingLogger(), saveStore: createSaveStore(createFakeStorage()), now: () => "2026-12-23T00:00:00.000Z", ...more });
}

function runToEnd(controller, watch = () => {}) {
  for (let i = 0; i < 60 * 400 && controller.getSnapshot().state.autopilot.phase !== AUTOPILOT_PHASE.COMPLETED; i += 1) {
    const { state } = controller.getSnapshot();
    assert.notEqual(state.autopilot.phase, AUTOPILOT_PHASE.STUCK, `${state.progress.areaId}: ${state.autopilot.stuckReason}`);
    controller.advance(STEP_MS);
    watch(controller.getSnapshot());
  }
  const { state } = controller.getSnapshot();
  const { areaId, objectiveId, stage } = state.progress;
  assert.equal(state.autopilot.phase, AUTOPILOT_PHASE.COMPLETED, `not finished in time: ${areaId}, ${objectiveId}, ${stage}, ${JSON.stringify(state.autopilot)}`);
  return state;
}

test("the chapter ends as before; going on keeps what the player has and saves at once", () => {
  const controller = newController();
  assert.equal(controller.goToNextChapter(), false, "nothing is running");
  controller.start();
  controller.advance(STEP_MS);
  assert.equal(controller.goToNextChapter(), false, "chapter 1 is not over");
  const end = runToEnd(controller);
  assert.equal(end.progress.stage, "chapter_complete");
  for (let i = 0; i < 300; i += 1) controller.advance(STEP_MS);
  assert.equal(controller.getSnapshot().state.progress.stage, "chapter_complete", "never on its own");
  assert.equal(getNextChapter(controller.getSnapshot().state, data), "CH02");
  assert.equal(controller.goToNextChapter(), true);
  controller.advance(STEP_MS);
  const { state, save } = controller.getSnapshot();
  assert.deepEqual([state.progress.chapterId, state.progress.areaId, state.progress.stage, state.progress.objectiveId, state.progress.checkpointId], ["CH02", "CH02-A01", "ch02_road", "CH02-OBJ-ROAD", "CH02-CP01"]);
  assert.equal(state.progress.quests["CH02-Q001"], "active");
  assert.equal(state.events["CH02-E001"].status, "completed");
  assert.deepEqual([state.player.x, state.player.y, state.player.facing], [60, 300, "east"]);
  for (const key of ["build", "items"]) assert.deepEqual(state.player[key], end.player[key], key);
  assert.equal(save.checkpointId, "CH02-CP01");
  assert.equal(getNextChapter(state, data), null);

  const again = newController();
  assert.deepEqual(again.importSave(controller.exportSave().text), { ok: true, persisted: true });
  assert.deepEqual(again.getSnapshot().state.progress, state.progress);
  assert.deepEqual(again.getSnapshot().state.player.items, end.player.items);
});

test("chapter 2 leaves the demos of chapter 1 as they were, step for step", () => {
  for (const [autopilotRoute, expected] of [["main", 7324], ["full", 11374]]) {
    const controller = newController({ autopilotRoute });
    controller.start();
    let steps = 0;
    runToEnd(controller, () => { steps += 1; });
    assert.equal(steps, expected, `${autopilotRoute}: change this number only when chapter 1 itself was changed on purpose`);
  }
});

test("a save from the end of chapter 1, made long before chapter 2, can go on right away", () => {
  const controller = newController();
  assert.equal(controller.importSave(OLD_END).ok, true);
  controller.resume();
  controller.advance(STEP_MS);
  const before = controller.getSnapshot().state;
  assert.equal(before.progress.stage, "village_return", "the direction sign is not even reached");
  controller.pause();
  assert.equal(controller.goToNextChapter(), true, "also from the pause menu");
  controller.advance(STEP_MS);
  const { state } = controller.getSnapshot();
  assert.equal(state.progress.areaId, "CH02-A01");
  assert.deepEqual(state.player.items, before.player.items);
  assert.equal(newController().importSave(controller.exportSave().text).ok, true);
});

test("the way on is closed before the end, and asking for it then changes nothing", () => {
  const state = createInitialState({ data, checkpointId: "CH01-CP01", seed: 1 });
  const asked = stepGame(state, { intents: [createNextChapterIntent()], autopilot: state.autopilot }, data);
  assert.deepEqual(asked, stepGame(state, { intents: [], autopilot: state.autopilot }, data));
});

test("the end of the chapter shows the button, and only there", () => {
  const host = createFakeDocument().createElement("div");
  let pressed = 0;
  const overlay = createStoryOverlay(host, data, { onNextChapter: () => { pressed += 1; } });
  const start = createInitialState({ data, checkpointId: "CH01-CP01", seed: 1 });
  const state = { ...start, flags: { ch01_completed: true }, progress: { ...start.progress, areaId: "CH01-A06", stage: "chapter_complete", objectiveId: "CH01-OBJ-CHAPTER-DONE" } };
  overlay.update({ state });
  const button = findButton(host, "继续第二章");
  assert.equal(button.hidden, false);
  button.click();
  assert.equal(pressed, 1);
  overlay.update({ state: start });
  assert.equal(button.hidden, true);
});

test("the way into the next chapter must arrive on a checkpoint that can be saved", () => {
  const broken = (change) => () => validateGameData(withChanges((copy) => change(copy.areas["CH01-A06"].exits.find((exit) => exit.nextChapter), copy)));
  assert.throws(broken((exit) => { exit.onReach.transition.position.x += 1; }), /does not arrive on checkpoint/);
  assert.throws(broken((exit) => { delete exit.requiresFlags; }), /needs a checkpoint and flags/);
  assert.throws(broken((exit, copy) => { copy.checkpoints["CH02-CP01"].saveable = false; }), /cannot be saved/);
});

/** The state right after arriving in chapter 2. */
function enterChapterTwo(logger = createRecordingLogger()) {
  const controller = newController({ logger });
  controller.importSave(OLD_END);
  controller.resume();
  controller.goToNextChapter();
  controller.advance(STEP_MS);
  return controller;
}

test("the demo goes through chapter 2, and every save on its way plays on to the same end", () => {
  const logger = createRecordingLogger();
  const controller = enterChapterTwo(logger);
  const saves = new Map();
  let counted = 0;
  const keep = ({ autoSaveCount }) => {
    if (autoSaveCount !== counted) saves.set(controller.exportSave().text, JSON.parse(controller.exportSave().text).checkpointId);
    counted = autoSaveCount;
  };
  keep(controller.getSnapshot());
  const end = runToEnd(controller, keep);
  assert.deepEqual([...saves.values()], LAST.checkpoints);
  assert.deepEqual(storyLog(logger), ORDER, "what happens, in this order");
  assert.deepEqual([end.progress.areaId, end.progress.stage, end.progress.objectiveId], [LAST.areaId, LAST.stage, LAST.objectiveId]);
  for (const [text, id] of saves) {
    const again = newController();
    assert.deepEqual(again.importSave(text), { ok: true, persisted: true }, id);
    again.resume();
    const other = runToEnd(again);
    assert.deepEqual([other.progress, other.flags, other.events], [end.progress, end.flags, end.events], id);
  }
});
const STORY = new Set(["area.entered", "event.completed", "encounter.completed", "quest.started", "quest.completed"]);
const storyLog = ({ entries }) =>
  entries.filter(({ event }) => STORY.has(event)).map(({ event, context }) => `${event}:${event === "area.entered" ? context.areaId : context.questId ?? context.eventId}`);
const ORDER = [
  "quest.started:CH02-Q001",
  "area.entered:CH02-A01",
  "event.completed:CH02-E001",
  "encounter.completed:CH02-E002",
  "event.completed:CH02-E002",
  "area.entered:CH02-A02",
  "event.completed:CH02-E003",
  "event.completed:CH02-E004",
  "event.completed:CH02-E005",
  "event.completed:CH02-E006",
  "area.entered:CH02-A03",
  "encounter.completed:CH02-E007",
  "event.completed:CH02-E007",
  "quest.completed:CH02-Q001",
  "quest.started:CH02-Q002",
  "area.entered:CH02-A04",
  "event.completed:CH02-E008",
  "area.entered:CH02-A05",
  "event.completed:CH02-E009",
  "event.completed:CH02-E010",
  "quest.completed:CH02-Q002",
  "quest.started:CH02-Q003",
  "area.entered:CH02-A04",
  "event.completed:CH02-E011",
  "area.entered:CH02-A06",
  "encounter.completed:CH02-E012",
  "event.completed:CH02-E012",
  "event.completed:CH02-E013",
  "area.entered:CH02-A07",
  "event.completed:CH02-E014",
  "area.entered:CH02-A08",
  "encounter.completed:CH02-E015",
  "event.completed:CH02-E015",
  "event.completed:CH02-E016",
  "event.completed:CH02-E017",
  "quest.completed:CH02-Q003",
];
const LAST = { areaId: "CH02-A08", stage: "ch02_complete", objectiveId: "CH02-OBJ-CHAPTER-DONE", checkpoints: ["CH02-CP01", "CH02-CP02", "CH02-CP03", "CH02-CP04", "CH02-CP05", "CH02-CP05", "CH02-CP06", "CH02-CP07", "CH02-CP08", "CH02-CP09", "CH02-CP10"] };

/** A player at the controls from the start of chapter 2. */
function createPlayer(change = (state) => state) {
  let state = change(enterChapterTwo().getSnapshot().state);
  const said = [];
  const send = (...intents) => {
    const result = stepGame(state, { intents, autopilot: state.autopilot }, data);
    ({ state } = result);
    for (const { context } of result.events) if (context.hint) said.push(context.hint);
    return result.events;
  };
  const walk = (...points) => {
    for (const [x, y] of points) {
      const { areaId } = state.progress;
      for (let i = 0; i < 1500; i += 1) {
        const [dx, dy] = [x - state.player.x, y - state.player.y];
        if (Math.hypot(dx, dy) < 2 || state.progress.areaId !== areaId) break;
        send(createMoveIntent(dx / Math.hypot(dx, dy), dy / Math.hypot(dx, dy)));
      }
    }
  };
  // answer: what is said when someone asks for something.
  const interact = (answer = true) => {
    send(createInteractIntent());
    for (let i = 0; i < 12 && Object.values(state.events).some(({ status }) => status === "in_progress"); i += 1) send(createAdvanceDialogueIntent(), createAnswerIntent(answer));
  };
  return { send, walk, interact, said, get state() { return state; } };
}
/** As if everything up to an area had been done. */
const standIn = (areaId, position, more) => (state) => ({ ...state, player: { ...state.player, ...position }, progress: { ...state.progress, areaId, enteredAreaId: areaId, ...more } });

test("the road is only free after the fight, also for who walks round it", () => {
  const player = createPlayer();
  player.walk([316, 300], [316, 440], [508, 440], [508, 145], [900, 145], [900, 300], [945, 300]);
  assert.equal(player.state.progress.areaId, "CH02-A01");
  assert.match(player.said.at(-1), /先回头看看/);
});

test("the stones in the canyon wait for the core, and the core for the first talk", () => {
  const player = createPlayer(standIn("CH02-A02", { x: 60, y: 402 }, { stage: "ch02_canyon" }));
  const turnFirst = () => { player.walk([300, 402], [300, 226], [354, 194]); player.interact(); };
  turnFirst();
  assert.deepEqual([player.state.puzzles, player.said.at(-1)], [{}, "先问问设施门口的人。"]);
  assert.equal(getInteractionPrompt(player.state, data).kind, "puzzle");
  player.walk([300, 226], [284, 226]);
  player.interact();
  assert.equal(player.state.flags.ch02_core_touched, undefined);
  player.walk([300, 402], [690, 402], [698, 390]);
  player.interact();
  assert.equal(player.state.progress.objectiveId, "CH02-OBJ-FACILITY");
  turnFirst();
  assert.deepEqual([player.state.puzzles, player.said.at(-1)], [{}, "先看看水从哪里来。"]);
  player.walk([284, 226]);
  player.interact();
  turnFirst();
  assert.equal(player.state.puzzles["puzzle.ch02-canyon"].a, 1);
});

test("however the stones lie, perceiving shows one way of the water from the spring", () => {
  const area = data.areas["CH02-A02"];
  for (let i = 0; i < 128; i += 1) {
    const parts = { a: i % 4, b: (i >> 2) % 4, c: (i >> 4) % 4, d: i >> 6 };
    const flags = withPuzzleFlags({}, { "puzzle.ch02-canyon": parts }, data);
    assert.equal(area.waterways.paths.filter((path) => isDecorShown(path, flags)).length, 1, JSON.stringify(parts));
  }
});

test("the city opens after the fight at the gate, and the well comes before the way north", () => {
  const player = createPlayer(standIn("CH02-A03", { x: 30, y: 402 }, { stage: "ch02_outskirts" }));
  player.walk([700, 402]);
  assert.equal(player.state.player.x < 470, true, "the gate is shut");
  assert.equal(player.state.world.encounter?.id, "CH02-ENC-GATE");
  const quarter = createPlayer(standIn("CH02-A04", { x: 620, y: 200 }, { stage: "ch02_quarter", objectiveId: "CH02-OBJ-WELL" }));
  quarter.walk([620, 8]);
  assert.deepEqual([quarter.state.progress.areaId, quarter.said.at(-1)], ["CH02-A04", "先和看井的人谈谈。"]);
});

test("the merchant talks once, then the same key opens the shop, with the prices of the design", () => {
  const { x, y } = data.areas["CH02-A04"].markers.find(({ id }) => id === "CH02-A04-MERCHANT");
  const player = createPlayer(standIn("CH02-A04", { x, y: y + 24 }, { stage: "ch02_quarter", objectiveId: "CH02-OBJ-WELL" }));
  player.interact();
  assert.equal(player.state.events["CH02-E028"].status, "completed");
  assert.equal(getInteractionPrompt(player.state, data).kind, "shop");
  assert.deepEqual([data.shops["shop.quarter"].stock, data.shops["shop.quarter"].buys], [data.shops["shop.village"].stock, data.shops["shop.village"].buys]);
});

test("nobody walks out of a fight into another area", () => {
  const player = createPlayer(standIn("CH02-A03", { x: 30, y: 402 }, { stage: "ch02_outskirts" }));
  player.walk([140, 402]);
  assert.equal(player.state.world.encounter?.id, "CH02-ENC-GATE");
  player.walk([8, 402]);
  assert.deepEqual([player.state.progress.areaId, player.said.at(-1)], ["CH02-A03", "还在战斗，现在走不开。"]);
});

test("no way into the fight, or to the people, passes by the checkpoint", () => {
  for (const [areaId, id] of [["CH02-A02", "CH02-CP02"], ["CH02-A03", "CH02-CP03"], ["CH02-A04", "CH02-CP04"], ["CH02-A06", "CH02-CP07"], ["CH02-A07", "CH02-CP08"], ["CH02-A08", "CH02-CP09"]]) {
    const { trigger } = data.checkpoints[id];
    const area = data.areas[areaId];
    const [x, half] = [trigger.x + trigger.w / 2, data.config.playerHalfSize];
    for (let y = half; y <= area.height - half; y += 2) {
      const solid = area.obstacles.some((o) => x + half > o.x && x - half < o.x + o.w && y + half > o.y && y - half < o.y + o.h);
      if (!solid) assert.ok(y >= trigger.y && y <= trigger.y + trigger.h, `${id} at ${y}`);
    }
  }
});

test("the station waits for the well, the columns for the station, and the shaft for the columns", () => {
  const player = createPlayer(standIn("CH02-A04", { x: 326, y: 496 }, { stage: "ch02_quarter", objectiveId: "CH02-OBJ-WELL" }));
  player.interact();
  assert.match(player.said.at(-1), /井盖封着/);
  const inside = createPlayer(standIn("CH02-A05", { x: 672, y: 206 }, { stage: "ch02_station", objectiveId: "CH02-OBJ-STATION", quests: { "CH02-Q002": "active" } }));
  inside.interact();
  assert.deepEqual([inside.said.at(-1), inside.state.flags.ch02_gauge_seen], ["几根水位管都一动不动。", undefined]);
  inside.walk([640, 384], [620, 532]);
  assert.equal(inside.said.at(-1), "先和设施旁边的人谈谈。");
  inside.walk([640, 384], [462, 368]);
  inside.interact();
  assert.equal(inside.state.flags.ch02_station_running, true);
  // Asked again, he only repeats his last words.
  inside.interact();
  assert.equal(inside.state.events["CH02-E009"].status, "completed");
  inside.walk([620, 400], [620, 532]);
  assert.deepEqual([inside.state.progress.areaId, inside.said.at(-1)], ["CH02-A05", "墙上的水位管在动。先看看刻度盘。"]);
  inside.walk([640, 384], [672, 206]);
  inside.interact();
  assert.deepEqual([inside.state.progress.objectiveId, inside.state.progress.quests["CH02-Q002"], inside.state.progress.quests["CH02-Q003"]], ["CH02-OBJ-BELOW", "completed", "active"]);
});

test("the quarter shows that the water is back only after the station was started", () => {
  const { decor, markers } = data.areas["CH02-A04"];
  const shown = (flags) => [...decor, ...markers].filter((item) => isDecorShown(item, flags)).map(({ kind }) => kind);
  const [before, after] = [shown({}), shown({ ch02_station_running: true })];
  assert.deepEqual(["water", "wellRingFull", "farmlandGreen"].map((kind) => [before.includes(kind), after.includes(kind)]), [[false, true], [false, true], [false, true]]);
  assert.deepEqual(["wellRing", "farmland"].map((kind) => [before.includes(kind), after.includes(kind)]), [[true, false], [true, false]]);
});

test("the full route also looks at what is optional, and ends the same way", () => {
  const controller = newController({ autopilotRoute: "full" });
  controller.importSave(OLD_END);
  controller.resume();
  controller.goToNextChapter();
  controller.advance(STEP_MS);
  const end = runToEnd(controller);
  for (const id of ["CH02-E022", "CH02-E023", "CH02-E027", "CH02-E024", "CH02-E025", "CH02-E026"]) assert.equal(end.events[id]?.status, "completed", id);
  assert.equal(end.progress.objectiveId, LAST.objectiveId);
});

test("the commission: asked at the well, one of three ways still carries water, thanks and reward, once", () => {
  const known = (state) => ({ ...state, flags: { ...state.flags, ch02_well_talked: true, ch02_city_gate_open: true, ch02_facility_open: true, ch02_vayne_joined: true } });
  const player = createPlayer((state) => known(standIn("CH02-A03", { x: 720, y: 204 }, { stage: "ch02_quarter", objectiveId: "CH02-OBJ-STATION" })(state)));
  const quest = () => player.state.progress.quests["CH02-Q004"];
  // Not asked yet: nothing is touched.
  player.interact();
  assert.match(player.said.at(-1), /池底积着土/);
  player.walk([600, 140]);
  player.interact();
  assert.match(player.said.at(-1), /先别动/);
  const toWell = [[600, 160], [660, 240], [660, 402], [936, 402], [300, 300], [408, 330]];
  const toPool = [[300, 300], [8, 300], [660, 402], [660, 290], [660, 240], [720, 204]];
  player.walk(...toWell);
  assert.equal(player.state.progress.areaId, "CH02-A04");
  player.interact(false);
  assert.notEqual(quest(), "active");
  player.interact();
  assert.equal(quest(), "active");
  player.walk(...toPool);
  assert.equal(player.state.progress.areaId, "CH02-A03");
  player.walk([600, 140]);
  player.interact();
  assert.match(player.said.at(-1), /进水口/);
  player.walk([720, 204]);
  player.interact();
  player.walk([840, 160], [840, 140]);
  player.interact();
  assert.equal(player.state.flags.ch02_pool_open, undefined, "the fallen in way gives nothing");
  player.walk([600, 160], [600, 140]);
  player.interact();
  assert.equal(player.state.flags.ch02_pool_open, true);
  player.walk(...toWell);
  const { build: { exp }, items } = player.state.player;
  player.interact();
  assert.equal(quest(), "completed");
  assert.deepEqual([player.state.player.build.exp - exp, player.state.player.items["item.coin"] - (items["item.coin"] ?? 0)], [10, 5]);
  const after = player.state.player;
  player.interact();
  assert.deepEqual([player.state.player.build, player.state.player.items], [after.build, after.items]);
});

test("the saves of earlier versions still load, and play on to the end on either route", () => {
  // The first version with chapter 2 up to the station, and the first with all of it.
  const saves = ["0.1.66", "0.1.70"].flatMap((version) => JSON.parse(readFileSync(new URL(`../fixtures/saves/v4-ch02-${version}.json`, import.meta.url), "utf8")));
  assert.equal(saves.length, 6 + 10);
  for (const save of saves) {
    for (const autopilotRoute of ["main", "full"]) {
      const controller = newController({ autopilotRoute });
      assert.deepEqual(controller.importSave(JSON.stringify(save)), { ok: true, persisted: true }, save.checkpointId);
      controller.resume();
      const { objectiveId, stage } = runToEnd(controller).progress;
      assert.deepEqual([objectiveId, stage], [LAST.objectiveId, LAST.stage], save.checkpointId);
    }
  }
});

test("a save of chapter 1 knows nothing of the water in chapter 2", () => {
  const controller = newController();
  controller.start();
  const end = runToEnd(controller);
  assert.deepEqual(Object.keys(end.flags).filter((id) => id.startsWith("ch02_")), []);
  const { flags } = enterChapterTwo().getSnapshot().state;
  assert.deepEqual([flags.ch02_level_mid, flags.ch02_split_leaks, flags.ch02_split_solved], [true, true, undefined]);
});

/** Everything done as far as the way down. */
const below = (areaId, position, more = [], progress = {}) => (state) => {
  const next = standIn(areaId, position, { stage: "ch02_corridor", objectiveId: "CH02-OBJ-CORRIDOR", ...progress })(state);
  return { ...next, flags: { ...next.flags, ...Object.fromEntries(["ch02_well_talked", "ch02_station_running", "ch02_gauge_seen", "ch02_shaft_open", ...more].map((id) => [id, true])) } };
};
const FOUGHT = ["ch02_corridor_fight_done"];
const CROSSED = [...FOUGHT, "ch02_corridor_open", "ch02_chamber_crossed"];
const chamber = { stage: "ch02_chamber", objectiveId: "CH02-OBJ-CHAMBER" };

test("the shaft opens after the columns were seen, leads down, and up again", () => {
  const player = createPlayer((state) => { const next = below("CH02-A04", { x: 326, y: 496 }, [], { stage: "ch02_station", objectiveId: "CH02-OBJ-BELOW" })(state); delete next.flags.ch02_shaft_open; return next; });
  player.walk([326, 446]);
  assert.equal(player.state.progress.areaId, "CH02-A04", "the cover is on");
  player.walk([326, 496]);
  player.interact();
  player.walk([326, 446]);
  assert.deepEqual([player.state.progress.areaId, player.state.progress.objectiveId], ["CH02-A06", "CH02-OBJ-CORRIDOR"]);
  player.walk([8, 280]);
  assert.deepEqual([player.state.progress.areaId, player.state.progress.stage], ["CH02-A04", "ch02_corridor"]);
});

test("of all places of the gate and the board only one gives both troughs enough, and what leaks is seen", () => {
  const solved = [];
  for (let i = 0; i < 6; i += 1) {
    const parts = { gate: i % 3, side: Math.floor(i / 3) };
    const flags = withPuzzleFlags({}, { "puzzle.ch02-split": parts }, data);
    if (flags.ch02_split_solved) solved.push(parts);
    assert.equal(Boolean(flags.ch02_split_leaks), parts.side === 0);
    // As much as comes from the north, less the leak.
    const shares = (name) => [1, 2, 3].find((n) => flags[`ch02_split_${name}_${n}`]) ?? 0;
    assert.equal(shares("well") + shares("deep"), 4);
    assert.equal(shares("deep_net"), shares("deep") - (parts.side === 0 ? 1 : 0));
  }
  assert.deepEqual(solved, [{ gate: 1, side: 1 }]);
});

test("dividing the water opens the way on and gives the old well a second stream", () => {
  const player = createPlayer(below("CH02-A06", { x: 702, y: 234 }, FOUGHT));
  player.interact();
  player.walk([700, 280], [946, 280]);
  assert.equal(player.state.progress.areaId, "CH02-A06", "both are not enough yet");
  player.walk([780, 280], [780, 244]);
  player.interact();
  assert.equal(player.state.events["CH02-E013"].status, "completed");
  assert.deepEqual(player.state.puzzles["puzzle.ch02-split"], { gate: 1, side: 1 });
  player.walk([780, 280], [946, 280]);
  assert.deepEqual([player.state.progress.areaId, player.state.progress.objectiveId], ["CH02-A07", "CH02-OBJ-CHAMBER"]);
  const streams = (flags) => data.areas["CH02-A04"].decor.filter((item) => item.kind === "water" && isDecorShown(item, flags)).length;
  assert.equal(streams(player.state.flags), streams({ ch02_station_running: true }) + 1);
});

test("the keepers' room is shut until the dripping wall is looked at; the vest is given once", () => {
  const player = createPlayer(below("CH02-A06", { x: 580, y: 344 }, FOUGHT));
  player.walk([580, 430]);
  assert.ok(player.state.player.y < 372);
  player.walk([580, 344]);
  player.interact();
  assert.equal(player.state.flags.ch02_keepers_room_found, true);
  player.walk([580, 400], [556, 432]);
  assert.deepEqual(getMapView(player.state, data).places.find(({ id }) => id === "corridor").marks.map(({ label }) => label), ["维护者小室"]);
  player.interact();
  assert.equal(player.state.player.items["equipment.keeper-vest"], 1);
  player.send(createInteractIntent());
  assert.equal(getActiveDialogue(player.state, data).lineCount, 2, "the shelf is empty now");
  for (let i = 0; i < 4; i += 1) player.send(createAdvanceDialogueIntent());
  assert.equal(player.state.player.items["equipment.keeper-vest"], 1);
  player.walk([580, 410], [580, 344]);
  assert.ok(player.state.player.y < 372, "and out again");
});

test("the water chamber: low to cross the floor, high for the planks, and no water over the player's head", () => {
  const player = createPlayer(below("CH02-A07", { x: 262, y: 332 }, [...FOUGHT, "ch02_corridor_open"], chamber));
  player.walk([262, 320], [460, 320]);
  assert.ok(player.state.player.x < 300, "in the middle the floor is under water");
  player.walk([262, 332]);
  player.interact();
  assert.equal(player.state.flags.ch02_level_low, true);
  // Half on the way through the pool the wheel is still in reach.
  player.walk([296, 325]);
  player.interact();
  assert.equal(player.state.flags.ch02_level_low, true, "not while someone stands there");
  player.walk([460, 320], [480, 334]);
  player.interact();
  assert.equal(player.state.flags.ch02_level_high, true);
  player.walk([480, 320], [400, 320]);
  assert.ok(player.state.player.x > 440, "the way back is under water now");
  player.walk([560, 220], [780, 220], [860, 280], [946, 280]);
  assert.equal(player.state.progress.areaId, "CH02-A07", "the gate to the hall is shut");
  player.walk([874, 236]);
  player.interact();
  assert.equal(player.state.events["CH02-E014"].status, "completed");
  // The wheels still turn: all the way back.
  player.walk([780, 220], [560, 220], [480, 334]);
  player.interact();
  player.interact();
  assert.equal(player.state.flags.ch02_level_low, true);
  player.walk([460, 320], [262, 320], [100, 280], [8, 280]);
  assert.equal(player.state.progress.areaId, "CH02-A06");
});

test("the service door: opened from the far side, then a short way both down and up, whatever the water does", () => {
  const outside = createPlayer(below("CH02-A04", { x: 908, y: 236 }, CROSSED, chamber));
  outside.walk([908, 194]);
  assert.equal(outside.state.progress.areaId, "CH02-A04", "barred");
  const player = createPlayer(below("CH02-A07", { x: 830, y: 100 }, CROSSED, chamber));
  player.interact();
  assert.equal(player.state.flags.ch02_shortcut_open, true);
  player.walk([864, 90], [864, 20]);
  assert.equal(player.state.progress.areaId, "CH02-A04");
  player.walk([908, 194]);
  assert.equal(player.state.progress.areaId, "CH02-A07");
  assert.equal(player.state.flags.ch02_level_mid, true, "the planks are down");
  player.walk([700, 220]);
  assert.ok(player.state.player.x > 740);
  player.walk([864, 90], [864, 20]);
  assert.equal(player.state.progress.areaId, "CH02-A04", "nobody is shut in");
});

test("the end: the record before the way into the depth, then the result, which stays behind when the player walks back", () => {
  const won = below("CH02-A08", { x: 866, y: 280 }, [...CROSSED, "ch02_guard_stopped"], { stage: "ch02_hall", objectiveId: "CH02-OBJ-GATE", quests: { "CH02-Q003": "active" } });
  const player = createPlayer((state) => ({ ...won(state), events: { ...state.events, "CH02-E015": { status: "completed" } } }));
  player.interact();
  assert.equal(player.said.at(-1), "先和维恩看看记录。");
  player.walk([946, 280]);
  assert.equal(player.state.progress.stage, "ch02_hall", "the way is shut");
  player.walk([838, 260], [838, 200]);
  player.interact();
  assert.equal(player.state.flags.ch02_record_read, true);
  player.walk([838, 260], [866, 280]);
  player.interact();
  assert.equal(player.state.progress.quests["CH02-Q003"], "completed");
  assert.equal(player.state.progress.checkpointId, "CH02-CP10");
  player.walk([946, 280]);
  const host = createFakeDocument().createElement("div");
  const overlay = createStoryOverlay(host, data);
  overlay.update({ state: player.state });
  assert.deepEqual([host.hidden, host.children[1].textContent], [false, "第二章完成。下一章方向：进入城市地下的水路网络。"]);
  assert.equal(getNextChapter(player.state, data), null, "chapter 3 does not exist yet");
  player.walk([800, 200], [560, 200], [500, 270], [300, 270], [8, 280]);
  assert.deepEqual([player.state.progress.areaId, player.state.progress.stage], ["CH02-A07", "ch02_complete"]);
  overlay.update({ state: player.state });
  assert.equal(host.hidden, true);
});
