// 0194: from the end of chapter 2 into chapter 3, and chapter 3's demo from there.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { STEP_MS } from "../../game/rules/constants.js";
import { validateGameData } from "../../game/rules/data-check.js";
import { getOpenCommissions } from "../../game/rules/commissions.js";
import { withPuzzleFlags } from "../../game/rules/puzzles.js";
import { getInteractionPrompt, getNextChapter, isResultStage } from "../../game/rules/queries.js";
import { getShopInReach } from "../../game/rules/shops.js";
import { isShown } from "../../game/rules/visibility.js";
import { getPoolState } from "../../game/render/overflow-figure.js";
import { createPlayerNotices } from "../../game/app/player-notices.js";
import { getOpenHint } from "../../game/rules/puzzle-hints.js";
import { findSounds } from "../../game/app/sound-player.js";
import { createStoryOverlay } from "../../game/ui/story-overlay.js";
import { createControlHints } from "../../game/ui/control-hints.js";
import { createNoticeBanner } from "../../game/ui/notice-banner.js";
import { createTouchControls } from "../../game/ui/touch-controls.js";
import { createFakeDocument, findButton } from "../fixtures/fake-dom.js";
import { createAdvanceDialogueIntent, createInteractIntent, createLeaveIntent } from "../../game/rules/intents.js";
import { readSaveText, saveToText, serializeSave } from "../../game/save/save-codec.js";
import { createRecordingLogger, withChanges } from "../fixtures/game-data.js";
import { createPlayerFrom, data, enterNextChapter, newController, runToEnd, standIn, storyLog } from "../fixtures/playthrough.js";

const saves = (name) => JSON.parse(readFileSync(new URL(`../fixtures/saves/${name}.json`, import.meta.url), "utf8")).map((save) => JSON.stringify(save));
/** In front of the open way at the end of chapter 2, saved long before chapter 3. */
const OLD_END = saves("v4-ch02-0.1.70").at(-1);
const enterChapterThree = (logger = createRecordingLogger()) => enterNextChapter(OLD_END, { logger });
const createPlayer = (change = (state) => state) => createPlayerFrom(change(enterChapterThree().getSnapshot().state));

test("chapter 2 ends as before; going on from its old saves keeps what the player has and saves at once", () => {
  const controller = newController();
  assert.equal(controller.importSave(OLD_END).ok, true);
  controller.resume();
  const end = runToEnd(controller);
  assert.equal(end.progress.stage, "ch02_complete", "never on its own");
  assert.equal(getNextChapter(end, data), "CH03");
  controller.pause();
  assert.equal(controller.goToNextChapter(), true, "also from the pause menu");
  controller.advance(STEP_MS);
  const { state, save } = controller.getSnapshot();
  assert.deepEqual([state.progress.chapterId, state.progress.areaId, state.progress.stage, state.progress.objectiveId, save.checkpointId], ["CH03", "CH03-A01", "ch03_gallery", "CH03-OBJ-GALLERY", "CH03-CP01"]);
  assert.equal(state.progress.quests["CH03-Q001"], "active");
  for (const key of ["build", "items"]) assert.deepEqual(state.player[key], end.player[key], key);
  assert.equal(newController().importSave(controller.exportSave().text).ok, true);
});

test("a commission of chapter 2 that was not finished is over in chapter 3", () => {
  const open = (stage) => getOpenCommissions({ progress: { stage, quests: { "CH02-Q004": "active" } }, events: {} }, data).length;
  assert.deepEqual([open("ch02_hall"), open("ch02_complete"), open("ch03_gallery")], [1, 0, 0]);
});

const ORDER = [
  "quest.started:CH03-Q001",
  "area.entered:CH03-A01",
  "event.completed:CH03-E001",
  "event.completed:CH03-E002",
  "encounter.completed:CH03-E003",
  "event.completed:CH03-E003",
  "area.entered:CH03-A02",
  "event.completed:CH03-E004",
  "event.completed:CH03-E005",
  "area.entered:CH03-A03",
  "encounter.completed:CH03-E006",
  "event.completed:CH03-E006",
  "event.completed:CH03-E007",
  "event.completed:CH03-E008",
  "event.completed:CH03-E009",
  "quest.completed:CH03-Q001",
  "quest.started:CH03-Q002",
  "area.entered:CH03-A04",
  "event.completed:CH03-E010",
  "event.completed:CH03-E011",
  "event.completed:CH03-E012",
  "event.completed:CH03-E013",
  "event.completed:CH03-E014",
  "quest.completed:CH03-Q002",
  "quest.started:CH03-Q003",
  "area.entered:CH03-A05",
  "event.completed:CH03-E015",
  "event.completed:CH03-E016",
  "event.completed:CH03-E017",
  "event.completed:CH03-E018",
  "quest.completed:CH03-Q003",
  "quest.started:CH03-Q004",
  "area.entered:CH03-A06",
  "encounter.completed:CH03-E019",
  "event.completed:CH03-E019",
  "event.completed:CH03-E020",
  "area.entered:CH03-A07",
  "encounter.completed:CH03-E021",
  "event.completed:CH03-E021",
  "event.completed:CH03-E022",
  "area.entered:CH03-A06",
  "event.completed:CH03-E023",
  "event.completed:CH03-E024",
  "event.completed:CH03-E025",
  "event.completed:CH03-E026",
  "event.completed:CH03-E027",
  "quest.completed:CH03-Q004",
];
const LAST = { areaId: "CH03-A06", stage: "ch03_complete", objectiveId: "CH03-OBJ-CHAPTER-DONE", checkpoints: [1, 2, 3, 4, 5, 6, 7, 7, 8, 9].map((number) => `CH03-CP0${number}`) };

test("the demo goes through chapter 3, and every save on its way plays on to the same end", () => {
  const logger = createRecordingLogger();
  const controller = enterChapterThree(logger);
  const kept = new Map();
  let counted = 0;
  const keep = ({ autoSaveCount }) => {
    if (autoSaveCount !== counted) kept.set(controller.exportSave().text, JSON.parse(controller.exportSave().text).checkpointId);
    counted = autoSaveCount;
  };
  keep(controller.getSnapshot());
  const end = runToEnd(controller, keep);
  assert.deepEqual([...kept.values()], LAST.checkpoints);
  assert.deepEqual(storyLog(logger), ORDER, "what happens, in this order");
  assert.deepEqual([end.progress.areaId, end.progress.stage, end.progress.objectiveId], [LAST.areaId, LAST.stage, LAST.objectiveId]);
  for (const [text, id] of kept) {
    const again = newController();
    assert.deepEqual(again.importSave(text), { ok: true, persisted: true }, id);
    again.resume();
    const other = runToEnd(again);
    assert.deepEqual([other.progress, other.flags, other.events], [end.progress, end.flags, end.events], id);
  }
});

test("the way to the guard is closed until the branch was looked at, and says so once each time", () => {
  const player = createPlayer();
  player.walk([465, 280]);
  assert.ok(player.state.player.x < 470);
  assert.deepEqual(player.said, ["先和维恩看看那条被封的支路。"]);
  player.walk([400, 280], [465, 280]);
  assert.equal(player.said.length, 2);
  player.walk([312, 280], [312, 110]);
  player.interact();
  player.walk([312, 280], [560, 280]);
  assert.equal(player.state.world.encounter?.id, "CH03-ENC-GALLERY");
  assert.deepEqual(player.said.slice(2), ["它举着盾，正面打不进去。绕到旁边去。"], "nothing more in the open way");
});

test("nobody gets round the guard: along the walls the fight starts too, and its doors hold", () => {
  const seen = (state) => ({ ...state, player: { ...state.player, x: 500, y: 280 }, flags: { ...state.flags, ch03_sealed_branch_seen: true } });
  for (const y of [68, 472]) {
    const player = createPlayer(seen);
    player.walk([500, y], [560, y]);
    assert.equal(player.state.world.encounter?.id, "CH03-ENC-GALLERY", `along y ${y}`);
  }
  // The guard hits nobody here, so that the door can be reached with it still standing.
  const player = createPlayer((state) => ({ ...seen(state), player: { ...state.player, x: 860, y: 280, hp: 99 } }));
  player.walk([940, 280]);
  assert.ok(player.state.player.x < 910);
  assert.ok(player.said.includes("举盾的守卫还挡在前面。"));
  const west = createPlayer();
  west.walk([0, 280]);
  assert.equal(west.state.progress.areaId, "CH03-A01", "no way back to chapter 2");
});

test("with a commission unfinished the next chapter is offered only once this one is over", () => {
  const end = enterNextChapterState();
  assert.equal(getNextChapter(end("ch02_hall", "active"), data), null);
  assert.equal(getNextChapter(end("ch02_hall", "completed"), data), "CH03");
  assert.equal(getNextChapter(end("ch02_complete", "active"), data), "CH03");
});

/** Chapter 2 with its last gate open, before or after it was walked through. */
function enterNextChapterState() {
  const controller = newController();
  controller.importSave(OLD_END);
  controller.resume();
  const state = runToEnd(controller);
  return (stage, status) => ({ ...state, progress: { ...state.progress, stage, quests: { ...state.progress.quests, "CH02-Q004": status } } });
}

/** In front of the first stone of the station, as it is found. */
const createPlayerAtStation = (flags = {}, position = { x: 300, y: 220 }) =>
  createPlayer((state) => ({ ...standIn("CH03-A02", position, { stage: "ch03_station" })(state), flags: { ...state.flags, ch03_sealed_branch_seen: true, ch03_gallery_fight_done: true, ...flags } }));

test("the station: water goes only where the openings lead, and one way of 64 brings it to both ends", () => {
  // Followed here on its own: which sides a stone opens to, and where each side leads.
  const STEP = { n: [0, -1, "s"], e: [1, 0, "w"], s: [0, 1, "n"], w: [-1, 0, "e"] };
  const TURN = "nesw";
  const OPEN = { a: "nes", b: "ne", c: "ns", d: "ns" };
  const at = { "0,1": "a", "0,0": "b", "1,0": "c", "1,2": "d", "2,0": "UPPER", "2,2": "LOWER", "0,2": "bend" };
  const opens = (name, places) => (name === "bend" ? "ne" : [...OPEN[name]].map((side) => TURN[(TURN.indexOf(side) + places[name]) % 4]).join(""));
  const reach = (places) => {
    const wet = new Set();
    const enter = (x, y, from) => {
      const name = at[`${x},${y}`];
      if (!name || wet.has(name)) return;
      if (name.length > 4) { wet.add(name); return; }
      if (!opens(name, places).includes(from)) return;
      wet.add(name);
      for (const side of opens(name, places)) if (side !== from) enter(x + STEP[side][0], y + STEP[side][1], STEP[side][2]);
    };
    enter(0, 1, "w");
    return wet;
  };
  const puzzle = data.puzzles["puzzle.ch03-station"];
  const solutions = [];
  for (let i = 0; i < 64; i += 1) {
    const places = { a: i % 4, b: (i >> 2) % 4, c: (i >> 4) % 2, d: i >> 5 };
    const flags = withPuzzleFlags({}, { [puzzle.id]: places }, data);
    const wet = reach(places);
    const said = [flags.ch03_station_fed, flags.ch03_station_turn_wet, flags.ch03_station_upper, flags.ch03_station_lower].map(Boolean);
    assert.deepEqual(said, ["a", "b", "UPPER", "LOWER"].map((name) => wet.has(name)), JSON.stringify(places));
    if (flags[puzzle.solvedWhen]) solutions.push(places);
    // What is seen says the same: water in every stretch behind an opening, a puddle where one leads nowhere.
    const leaves = (name, side) => wet.has(name) && opens(name, places).includes(side);
    const expected = { "250,170": leaves("a", "n"), "250,290": leaves("a", "s"), "300,220": leaves("a", "e"), "320,120": leaves("b", "e"), "196,120": leaves("b", "w"), "500,120": wet.has("UPPER"), "600,150": wet.has("UPPER"), "500,320": wet.has("LOWER"), "600,290": wet.has("LOWER") };
    const area = data.areas["CH03-A02"];
    const shown = area.decor.filter((item) => /^(water|puddle)$/.test(item.kind) && isShown(item, flags));
    for (const [point, is] of Object.entries(expected)) {
      const [x, y] = point.split(",").map(Number);
      assert.equal(shown.some((item) => x >= item.x && x <= item.x + item.w && y >= item.y && y <= item.y + item.h), is, `${point} ${JSON.stringify(places)}`);
    }
    for (const [name, end] of [["a", "a"], ["b", "b"], ["c", "UPPER"], ["d", "LOWER"]]) {
      const marker = area.markers.find(({ id }) => id === `CH03-A02-STONE-${name.toUpperCase()}`);
      assert.equal(flags[marker.wetWhenFlag] === true, wet.has(end), `stone ${name}`);
    }
    const felt = area.waterways.paths.filter((path) => isShown(path, flags));
    for (const [end, y] of [["UPPER", 164], ["LOWER", 276]]) assert.equal(felt.some(({ points }) => points.at(-1)[1] === y), wet.has(end), `felt ${end}`);
  }
  assert.deepEqual(solutions, [{ a: 2, b: 1, c: 1, d: 1 }]);
});

test("the station's door says why it stays shut, the wheel uncovers the map and the log, and one can walk to and fro", () => {
  const player = createPlayerAtStation({}, { x: 800, y: 438 });
  assert.ok(!isShown(data.areas["CH03-A02"].markers.find(({ id }) => id === "CH03-A02-MAP"), player.state.flags));
  player.walk([940, 438]);
  assert.ok(player.state.player.x < 910);
  assert.deepEqual(player.said, ["门和水轮连在一起。先让水轮转起来。"]);
  player.walk([791, 438], [791, 150]);
  player.interact();
  assert.equal(player.state.flags.ch03_map_seen, undefined, "nothing to see behind the slabs");

  const open = createPlayerAtStation({ ch03_wheel_turning: true }, { x: 800, y: 438 });
  open.walk([926, 438]);
  open.walk([946, 438]);
  assert.equal(open.said.at(-1), "先和维恩看看分区图。");
  open.walk([791, 438], [791, 150]);
  open.interact();
  assert.equal(open.state.progress.objectiveId, "CH03-OBJ-EDGE");
  open.walk([791, 438], [30, 438], [4, 438]);
  assert.equal(open.state.progress.areaId, "CH03-A01", "and back again");
  assert.equal(open.state.progress.stage, "ch03_station");
  open.walk([950, 280]);
  assert.equal(open.state.progress.areaId, "CH03-A02");
});

/** On the dry edge, the animal gone. */
const createPlayerAtEdge = (flags = {}, position = { x: 200, y: 330 }) =>
  createPlayer((state) => ({ ...standIn("CH03-A03", position, { stage: "ch03_edge", objectiveId: "CH03-OBJ-EDGE" })(state), flags: { ...state.flags, ch03_wheel_turning: true, ch03_map_seen: true, ch03_edge_fight_done: true, ...flags }, events: { ...state.events, ...(flags.ch03_edge_fight_done === false ? {} : { "CH03-E006": { status: "completed" } }) } }));

test("the edge: four shares of water, and one of 6 places gives both enough", () => {
  const puzzle = data.puzzles["puzzle.ch03-edge"];
  const area = data.areas["CH03-A03"];
  const solutions = [];
  for (let i = 0; i < 6; i += 1) {
    const places = { gate: i % 3, board: i >= 3 ? 1 : 0 };
    const flags = withPuzzleFlags({}, { [puzzle.id]: places }, data);
    // The intake takes 2, or 1 past its board; the gate serves the cistern or the field first, with 2.
    const left = 4 - (places.board ? 1 : 2);
    const [cistern, field] = [[0, 0], [2, left - 2], [left - 2, 2]][places.gate];
    const share = (name) => [2, 1].find((count) => flags[`ch03_edge_${name}_${count}`]) ?? 0;
    assert.deepEqual([share("cistern"), share("field")], [cistern, field], JSON.stringify(places));
    assert.equal(share("intake"), 4 - left);
    assert.equal(flags[puzzle.solvedWhen] === true, cistern >= 2 && field >= 1);
    if (flags[puzzle.solvedWhen]) solutions.push(places);
    const wetAt = (x, y) => area.decor.some((item) => /^(water|basinWater)$/.test(item.kind) && isShown(item, flags) && x >= item.x && x <= item.x + item.w && y >= item.y && y <= item.y + item.h);
    assert.deepEqual([wetAt(230, 230), wetAt(280, 228), wetAt(600, 228), wetAt(300, 180), wetAt(400, 120)], [cistern >= 2, cistern > 0, field > 0, places.gate > 0, true], `seen ${JSON.stringify(places)}`);
    assert.equal(area.decor.some((item) => item.kind === "puddle" && isShown(item, flags)), cistern === 1, "one share only wets the bottom");
    const felt = area.waterways.paths.filter((path) => isShown(path, flags)).map(({ points, end }) => `${points.at(-1)[0]}:${end}`);
    assert.deepEqual(felt.sort(), ["530:flows", ...(cistern ? [`262:${cistern >= 2 ? "flows" : "still"}`] : []), ...(field ? ["684:flows"] : [])].sort());
  }
  assert.deepEqual(solutions, [{ gate: 1, board: 1 }]);
});

test("the edge by hand: every step says what comes first, and the place answers what was done", () => {
  const player = createPlayerAtEdge();
  const last = () => player.said.at(-1);
  player.walk([320, 330], [320, 150]);
  player.interact();
  assert.equal(last(), "先问问水窖旁的人。");
  player.walk([530, 200]);
  player.interact();
  assert.equal(last(), "先让水窖和菜地都有一点水。");
  player.walk([620, 420], [946, 420]);
  assert.equal(last(), "水窖和菜地还缺水。先想想办法。");
  player.walk([300, 420], [245, 312]);
  const talk = () => {
    player.send(createInteractIntent());
    const { dialogueId } = player.state.events["CH03-E007"];
    player.interact();
    return dialogueId;
  };
  assert.equal(talk(), "CH03-DLG-003");
  assert.equal(player.state.progress.objectiveId, "CH03-OBJ-EASE");
  assert.equal(talk(), "CH03-DLG-022");
  player.walk([320, 312], [452, 312], [452, 150]);
  player.interact();
  player.walk([320, 150]);
  player.interact();
  assert.equal(player.state.flags.ch03_edge_eased, true);
  player.walk([320, 312], [245, 312]);
  assert.equal(talk(), "CH03-DLG-023");
  assert.equal(player.state.progress.objectiveId, "CH03-OBJ-INTAKE", "talking again changes nothing");
  player.walk([620, 420], [946, 420]);
  assert.equal(last(), "抽水口的刻度上有新的湿痕。先看一看。");
  player.walk([620, 420], [530, 200]);
  player.interact();
  assert.equal(player.state.progress.quests["CH03-Q001"], "completed");
  player.walk([620, 420], [4, 420]);
  assert.equal(player.state.progress.areaId, "CH03-A02");
  player.walk([950, 438]);
  assert.equal(player.state.progress.areaId, "CH03-A03");
  player.walk([950, 420]);
  assert.deepEqual([player.state.progress.areaId, player.state.progress.stage, player.state.progress.quests["CH03-Q002"]], ["CH03-A04", "ch03_settlement", "active"]);
  player.walk([4, 300]);
  assert.equal(player.state.progress.areaId, "CH03-A03");
});

/** Where one stands to reach each thing of the settlement. */
const AT = { KEEPER: [470, 246], STONES: [250, 198], SILT: [416, 198], NODE: [520, 206], THERON: [572, 236], TOOLS: [615, 300], LETTER: [326, 306], MERCHANT: [240, 290], RESIDENT: [740, 320], VAYNE: [360, 240] };
const createPlayerAtSettlement = (flags = {}) =>
  createPlayer((state) => ({ ...standIn("CH03-A04", { x: 540, y: 306 }, { stage: "ch03_settlement", objectiveId: "CH03-OBJ-KEEPER", quests: { ...state.progress.quests, "CH03-Q002": "active" } })(state), flags: { ...state.flags, ch03_edge_eased: true, ch03_intake_seen: true, ...flags } }));

test("the settlement by hand, stones or silt first: every step says what comes first, and the water shows how far it is", () => {
  const DECOR = data.areas["CH03-A04"].decor;
  for (const order of [["STONES", "SILT"], ["SILT", "STONES"]]) {
    const player = createPlayerAtSettlement();
    const use = (name) => {
      player.walk([AT[name][0], 306], AT[name]);
      player.send(createInteractIntent());
      const lines = Object.values(player.state.events).find(({ status }) => status === "in_progress")?.dialogueId;
      const changed = { STONES: "ch03_stones_cleared", SILT: "ch03_silt_cleared", NODE: "ch03_node_one_stable" }[name];
      if (changed && lines) {
        // The lines tell of what has changed: it has already, but the rest waits for the end.
        assert.equal(player.state.flags[changed], true, name);
        assert.equal(player.state.progress.objectiveId, "CH03-OBJ-NODE");
      }
      player.interact();
      player.walk([AT[name][0], 306]);
      return lines;
    };
    const last = () => player.said.at(-1);
    // What is drawn last at a point of the stream: water, or something that hides or blocks it.
    const seen = (x) => DECOR.filter((item) => isShown(item, player.state.flags) && x >= item.x && x < item.x + item.w && 138 >= item.y && 138 < item.y + item.h).at(-1)?.kind;
    const felt = () => data.areas["CH03-A04"].waterways.paths.filter((path) => isShown(path, player.state.flags)).map(({ points, end }) => `${points.at(-1)} ${end}`);
    assert.deepEqual(felt(), ["226,138 swirls"]);
    const stream = () => [100, 250, 330, 416, 470, 700].map(seen).join(" ");
    assert.equal(stream(), "water fallenStones channel silt channel channel");
    for (const name of [...order, "NODE"]) {
      use(name);
      assert.equal(last(), "先和照看节点的人谈谈。", name);
    }
    assert.equal(use("RESIDENT"), "CH03-DLG-017");
    assert.equal(use("KEEPER"), "CH03-DLG-005");
    use("NODE");
    assert.equal(last(), "水还过不来。先把水路清开。");
    assert.equal(use(order[0]), order[0] === "STONES" ? "CH03-CLUE-005" : "CH03-CLUE-006");
    assert.equal(stream(), order[0] === "STONES" ? "water water water silt channel channel" : "water fallenStones channel channel channel channel");
    assert.deepEqual(felt(), [order[0] === "STONES" ? "388,138 swirls" : "226,138 swirls"]);
    use("NODE");
    assert.equal(last(), "水还过不来。先把水路清开。");
    assert.equal(use(order[1]), order[1] === "STONES" ? "CH03-CLUE-019" : "CH03-CLUE-006", "never of silt that is gone");
    assert.equal(stream(), "water water water water water channel");
    assert.deepEqual(felt(), ["486,138 swirls"]);
    const people = () => data.areas["CH03-A04"].markers.filter((marker) => marker.kind === "npc" && isShown(marker, player.state.flags)).map(({ label }) => label).join("、");
    assert.equal(people(), "照看节点的人、维恩、居民");
    assert.equal(use("MERCHANT"), undefined, "nobody has come yet");
    player.walk([430, 306], [430, 530]);
    assert.equal(last(), "先恢复旧节点。");
    player.walk([430, 306]);
    assert.equal(use("NODE"), "CH03-DLG-006");
    assert.equal(stream(), "water water water water water water");
    assert.deepEqual(felt(), ["612,536 flows"]);
    assert.equal(people(), "照看节点的人、瑟恩、维恩、居民、换货的人");
    assert.equal(player.state.progress.objectiveId, "CH03-OBJ-THERN");
    player.walk([430, 530]);
    assert.equal(last(), "先和瑟恩谈谈。");
    player.walk([430, 306]);
    assert.deepEqual(["RESIDENT", "VAYNE", "LETTER", "MERCHANT"].map(use), ["CH03-DLG-018", "CH03-DLG-020", "CH03-DLG-015", "CH03-DLG-016"]);
    player.walk(AT.MERCHANT);
    assert.equal(getShopInReach({ story: player.state, world: player.state.world, player: player.state.player }, data)?.id, "shop.quarter");
    player.walk([240, 306]);
    assert.equal(use("THERON"), "CH03-DLG-007");
    assert.equal(player.state.progress.quests["CH03-Q002"], "completed");
    assert.equal(use("THERON"), undefined, "gone");
    const bark = () => player.state.player.items["item.raider-bark"] ?? 0;
    const before = bark();
    assert.equal(use("TOOLS"), "CH03-CLUE-015");
    assert.equal(bark(), before + 1);
    player.walk([540, 330], [430, 330], [430, 536]);
    assert.deepEqual([player.state.progress.areaId, player.state.progress.stage, player.state.progress.quests["CH03-Q003"]], ["CH03-A05", "ch03_records", "active"]);
    player.walk([90, 6]);
    assert.equal(player.state.progress.areaId, "CH03-A04");
    assert.ok(Math.hypot(player.state.player.x - 430, player.state.player.y - 508) < 12, "where one left it");
  }
});

test("the node is heard when it turns, and the check knows where flagsFirst belongs", () => {
  assert.ok(data.soundCues.some(({ event, when, sound }) => event === "flag.set" && when.flagId === "ch03_node_one_stable" && sound === "sound.small-node"));
  for (const id of ["CH03-E010", "CH03-E034"]) assert.throws(() => validateGameData(withChanges((copy) => { copy.events[id].flagsFirst = true; })), /flagsFirst is for looking/);
  assert.throws(() => validateGameData(withChanges((copy) => { copy.areas["CH03-A04"].waterways.paths[2].showWhenAlso = "ch03_nothing"; })), /ch03_nothing/);
});

test("nobody gets past the animal, and nothing can be moved while it is there", () => {
  for (const y of [308, 420, 512]) {
    const player = createPlayerAtEdge({ ch03_edge_fight_done: false }, { x: 60, y: 420 });
    player.walk([110, y], [175, y]);
    assert.equal(player.state.world.encounter?.id, "CH03-ENC-EDGE", `at y ${y}`);
  }
  // All the floor that can be reached without stepping into the fight ends before the rocks do.
  const area = data.areas["CH03-A03"];
  const { trigger } = data.encounters["CH03-ENC-EDGE"];
  const free = (x, y) => x >= 8 && y >= 8 && x <= 952 && y <= 532 && !area.obstacles.some((o) => x > o.x - 8 && x < o.x + o.w + 8 && y > o.y - 8 && y < o.y + o.h + 8);
  const inFight = (x, y) => x >= trigger.x && x <= trigger.x + trigger.w && y >= trigger.y && y <= trigger.y + trigger.h;
  const seen = new Set(["60,420"]);
  for (const place of seen) {
    const [x, y] = place.split(",").map(Number);
    for (const [nx, ny] of [[x + 4, y], [x - 4, y], [x, y + 4], [x, y - 4]]) if (free(nx, ny) && !inFight(nx, ny)) seen.add(`${nx},${ny}`);
  }
  assert.ok(Math.max(...[...seen].map((place) => Number(place.split(",")[0]))) < 170, "no way round");
  const player = createPlayerAtEdge({ ch03_edge_fight_done: false }, { x: 320, y: 150 });
  player.interact();
  assert.equal(player.said.at(-1), "那只动物还在附近，现在动手太危险。");
});

test("under the old log lies a herb pouch", () => {
  const player = createPlayerAtStation({ ch03_wheel_turning: true }, { x: 706, y: 350 });
  const before = player.state.player.items["item.herb-pouch"] ?? 0;
  player.interact();
  assert.equal(player.state.player.items["item.herb-pouch"], before + 1);
});

test("the check finds a closed way that nothing opens, or that says nothing", () => {
  const broken = (change) => () => validateGameData(withChanges((copy) => change(copy.areas["CH03-A01"].closedWays[0])));
  assert.throws(broken((way) => { way.flag = "ch03_gallery_fight_dnoe"; }), /nothing opens with flag/);
  assert.throws(broken((way) => { way.text = " "; }), /has no text/);
  assert.throws(broken((way) => { way.trigger.w = 0; }), /trigger must be a non-empty rect/);
});

/** Where one stands to reach each thing in the keepers' gallery. */
const IN_RECORDS = { ORDERS: [285, 226], MODEL: [510, 334], GATE: [840, 270], VAYNE: [660, 270], LIGHT: [790, 200] };
const createPlayerInRecords = () =>
  createPlayer((state) => ({ ...standIn("CH03-A05", { x: 90, y: 320 }, { stage: "ch03_records", objectiveId: "CH03-OBJ-RECORDS", quests: { ...state.progress.quests, "CH03-Q003": "active" } })(state), flags: { ...state.flags, ch03_node_one_stable: true, ch03_thern_argued: true } }));

test("the keepers' records in every order: the door opens only after all three and the talk, and each refusal says what is missing", () => {
  const THREE = ["ORDERS", "MODEL", "GATE"];
  const LINES = { ORDERS: "CH03-CLUE-001", MODEL: "CH03-CLUE-002", GATE: "CH03-CLUE-003", VAYNE: "CH03-DLG-008" };
  for (const order of THREE.flatMap((first) => THREE.filter((x) => x !== first).map((second) => [first, second, THREE.find((x) => x !== first && x !== second)]))) {
    const player = createPlayerInRecords();
    const last = () => player.said.at(-1);
    const use = (name) => {
      player.walk([IN_RECORDS[name][0], 320], IN_RECORDS[name]);
      player.send(createInteractIntent());
      const lines = Object.values(player.state.events).find(({ status }) => status === "in_progress")?.dialogueId;
      player.interact();
      player.walk([IN_RECORDS[name][0], 320]);
      return lines;
    };
    /** Tries the door; true: it is open. */
    const tryDoor = () => {
      player.walk([800, 320], [800, 530]);
      const through = player.state.progress.areaId === "CH03-A06";
      if (!through) player.walk([800, 320]);
      return through;
    };
    for (const name of order) {
      assert.equal(tryDoor(), false);
      assert.equal(last(), "走廊里还有没看过的地方。");
      assert.equal(use("VAYNE"), undefined, "nothing to put together yet");
      assert.equal(last(), "走廊里还有没看过的地方。");
      assert.equal(use(name), LINES[name]);
    }
    assert.equal(tryDoor(), false);
    assert.equal(last(), "先和维恩谈谈看到的东西。");
    assert.equal(player.state.progress.quests["CH03-Q003"], "active");
    assert.equal(use("VAYNE"), LINES.VAYNE);
    assert.deepEqual([player.state.progress.quests["CH03-Q003"], player.state.progress.objectiveId], ["completed", "CH03-OBJ-PROVING"]);
    assert.equal(tryDoor(), true);
    assert.deepEqual([player.state.progress.stage, player.state.progress.objectiveId, player.state.progress.quests["CH03-Q004"]], ["ch03_proving", "CH03-OBJ-STONE", "active"]);
    player.walk([90, 4]);
    assert.equal(player.state.progress.areaId, "CH03-A05", "and back again");
    assert.ok(player.state.player.y < 494);
    assert.equal(player.state.flags.ch03_side_room_found, undefined, "the room is no part of it");
  }
});

test("the room beside the fallen gate: closed until its bricks are pushed, and its tablet is given once", () => {
  const player = createPlayerInRecords();
  const covered = () => data.areas["CH03-A05"].obstacles.filter(({ cover, openWhenFlag }) => cover && !player.state.flags[openWhenFlag]).length;
  player.walk([790, 320], [790, 110]);
  assert.ok(player.state.player.y > 164, "a wall like the others");
  assert.equal(covered(), 2);
  player.interact();
  assert.equal(covered(), 0);
  const read = () => {
    player.walk([786, 102]);
    player.send(createInteractIntent());
    const { dialogueId } = player.state.events["CH03-E036"];
    player.interact();
    return dialogueId;
  };
  assert.equal(read(), "CH03-CLUE-017");
  assert.equal(player.state.player.items["equipment.notched-tablet"], 1);
  assert.equal(read(), "CH03-CLUE-018", "the tablet is no longer there");
  assert.equal(player.state.player.items["equipment.notched-tablet"], 1);
  player.walk([790, 320]);
  assert.ok(player.state.player.y > 300, "and out again");
  // On either side of the fallen gate nothing moves, whatever was seen.
  const { obstacles, waterways: { paths } } = data.areas["CH03-A05"];
  assert.deepEqual(paths.map(({ end, points }) => [end, ...points.map(([x]) => x > 895)]), [["still", false, false], ["still", true, true]]);
  // Nothing behind the gate, nor outside the walls of the opened room, can be walked to.
  const free = (x, y) => x >= 8 && y >= 8 && x <= 952 && y <= 532 && !obstacles.some((o) => !(o.cover || o.kind === "gate") && x > o.x - 8 && x < o.x + o.w + 8 && y > o.y - 8 && y < o.y + o.h + 8);
  const seen = new Set(["90,48"]);
  for (const place of seen) {
    const [x, y] = place.split(",").map(Number);
    for (const [nx, ny] of [[x + 2, y], [x - 2, y], [x, y + 2], [x, y - 2]]) if (free(nx, ny)) seen.add(`${nx},${ny}`);
  }
  const reached = [...seen].map((place) => place.split(",").map(Number));
  assert.ok(reached.some(([x, y]) => x > 780 && y < 100), "the room itself");
  assert.deepEqual(reached.filter(([x, y]) => x > 880 || (y < 150 && x > 134 && (x < 700 || x > 860))), []);
  assert.equal(data.worldMaps.CH03.nodes.find(({ id }) => id === "records").marks[0].flag, "ch03_side_room_found");
});

const PROVED = { "CH03-E019": { status: "completed" }, "CH03-E020": { status: "completed" } };
const OVER = { ...PROVED, "CH03-E021": { status: "completed" } };
/** In the proving ground or at the second node, with what has happened there. */
const createPlayerBeyond = (areaId, position, flags = {}, events = {}) =>
  createPlayer((state) => ({
    ...standIn(areaId, position, { stage: areaId === "CH03-A06" ? "ch03_proving" : "ch03_second", objectiveId: areaId === "CH03-A06" ? "CH03-OBJ-STONE" : "CH03-OBJ-SECOND", quests: { ...state.progress.quests, "CH03-Q004": "active" } })(state),
    flags: { ...state.flags, ch03_node_one_stable: true, ch03_thern_argued: true, ch03_silent_day_known: true, ...flags },
    events: { ...state.events, ...events },
  }));
const FOUGHT = { ch03_proving_fight_done: true };
const TOUCHED = { ...FOUGHT, ch03_link_touched: true };
const QUIET = { ...TOUCHED, ch03_guardian_stopped: true };

test("the proving ground: the stone waits for the fight, the way on for the stone, and the valve for the second node", () => {
  // Along the works one can come to the stone past the fight; it does not help.
  const early = createPlayerBeyond("CH03-A06", { x: 160, y: 236 });
  early.walk([480, 236]);
  assert.equal(early.state.world.encounter ?? null, null);
  early.interact();
  assert.equal(early.said.at(-1), "敌人还在附近，现在动手太危险。");
  early.walk([660, 236]);
  early.interact();
  assert.equal(early.said.at(-1), "敌人还在附近，现在动手太危险。");
  early.walk([860, 236], [860, 300], [950, 300]);
  assert.equal(early.said.at(-1), "先看看中间的石头。");
  assert.equal(early.state.progress.areaId, "CH03-A06");

  const player = createPlayerBeyond("CH03-A06", { x: 480, y: 300 }, FOUGHT, { "CH03-E019": PROVED["CH03-E019"] });
  player.walk([660, 300], [660, 236]);
  player.interact();
  assert.equal(player.said.at(-1), "有一边还没有水。先找到第二处节点。");
  player.walk([660, 300], [950, 300]);
  assert.equal(player.said.at(-1), "先看看中间的石头。", "winning is not enough");
  player.walk([480, 300], [480, 250]);
  player.interact();
  assert.equal(player.state.progress.objectiveId, "CH03-OBJ-SECOND");
  player.walk([480, 300], [950, 300]);
  assert.deepEqual([player.state.progress.areaId, player.state.progress.stage, player.state.progress.objectiveId], ["CH03-A07", "ch03_second", "CH03-OBJ-SECOND"]);
  player.walk([4, 300]);
  assert.deepEqual([player.state.progress.areaId, player.state.progress.objectiveId], ["CH03-A06", "CH03-OBJ-SECOND"]);
});

test("nobody gets past what guards the second node, whichever way one walks", () => {
  const area = data.areas["CH03-A07"];
  const { trigger } = data.encounters["CH03-ENC-OVERFLOW"];
  const free = (x, y) => x >= 8 && y >= 8 && x <= 952 && y <= 532 && !area.obstacles.some((o) => x > o.x - 8 && x < o.x + o.w + 8 && y > o.y - 8 && y < o.y + o.h + 8);
  const inFight = (x, y) => x >= trigger.x && x <= trigger.x + trigger.w && y >= trigger.y && y <= trigger.y + trigger.h;
  const reach = (from, open) => {
    const seen = new Set([from]);
    for (const place of seen) {
      const [x, y] = place.split(",").map(Number);
      for (const [nx, ny] of [[x + 2, y], [x - 2, y], [x, y + 2], [x, y - 2]]) if (free(nx, ny) && (open || !inFight(nx, ny))) seen.add(`${nx},${ny}`);
    }
    return [...seen].map((place) => place.split(",").map(Number));
  };
  assert.ok(Math.max(...reach("36,300", false).map(([x]) => x)) < 131);
  // Afterwards the node, the latch and the heap can be reached, but nothing outside the banks.
  const all = reach("36,300", true);
  for (const id of ["NODE", "LATCH", "PILE"]) {
    const marker = area.markers.find((one) => one.id === `CH03-A07-${id}`);
    assert.ok(all.some(([x, y]) => Math.hypot(x - marker.x, y - marker.y) < 36), id);
  }
  assert.deepEqual(all.filter(([x, y]) => y < 60 || y > 496 || x > 940), []);
});

test("the second node: only once it lies still, then little water that stays the same, and a short way home", () => {
  const seen = (player) => {
    const area = data.areas["CH03-A07"];
    const kinds = new Set(area.decor.filter((item) => isShown(item, player.state.flags)).map(({ kind }) => kind));
    return [kinds.has("surgeWater"), kinds.has("water"), getPoolState(area.formPools, null, player.state.flags), ...area.waterways.paths.filter((path) => isShown(path, player.state.flags)).map(({ end, strength }) => `${end} ${strength}`)];
  };
  const early = createPlayerBeyond("CH03-A07", { x: 770, y: 266 }, TOUCHED, PROVED);
  early.interact();
  assert.equal(early.said.at(-1), "泥石还围着节点，过不去。");
  assert.deepEqual(seen(early), [true, false, "dry", "swirls uneven"]);

  const player = createPlayerBeyond("CH03-A07", { x: 908, y: 114 }, QUIET, OVER);
  assert.deepEqual(seen(player), [true, false, "swelling", "swirls uneven"]);
  player.interact();
  assert.equal(player.said.at(-1), "水忽涨忽落，门外的田埂还不能走。先恢复节点。");
  player.walk([864, 100], [864, 30]);
  assert.ok(player.state.player.y > 60);
  player.walk([900, 190], [770, 190], [768, 270]);
  player.send(createInteractIntent());
  assert.equal(player.state.events["CH03-E022"].dialogueId, "CH03-CLUE-007");
  assert.equal(player.state.flags.ch03_node_two_open, true, "the lines tell of what has changed");
  player.interact();
  assert.equal(player.state.progress.objectiveId, "CH03-OBJ-BALANCE");
  assert.deepEqual(seen(player), [false, true, "low", "flows weak"]);
  player.walk([770, 190], [900, 190], [908, 114]);
  player.interact();
  player.walk([864, 100], [864, 10]);
  assert.equal(player.state.progress.areaId, "CH03-A04", "straight to the settlement");
  player.walk([870, 300], [954, 300]);
  assert.equal(player.state.progress.areaId, "CH03-A07", "and back");
  assert.equal(player.state.progress.objectiveId, "CH03-OBJ-BALANCE");
  // By the records as well: nothing of the story is passed over by the short way.
  player.walk([770, 190], [740, 300], [4, 300]);
  player.walk([660, 300], [660, 236]);
  player.interact();
  assert.equal(player.state.puzzles["puzzle.ch03-balance"].east, 1, "its valve can be moved now");
});

test("two nodes: each side takes from the other, the stone waits for both, and the link can be stopped and started for ever", () => {
  const area = data.areas["CH03-A06"];
  const valve = (side) => `CH03-A06-VALVE-${side}`;
  const seen = (player, kind) => area.decor.filter((item) => item.kind === kind && isShown(item, player.state.flags));
  const felt = (player) => area.waterways.paths.filter((path) => isShown(path, player.state.flags)).map(({ end, strength = "" }) => `${end} ${strength}`.trim());
  const text = () => getInteractionPrompt(player.state, data);
  /** The second node: its ring, its pools and its water. */
  const elsewhere = () => {
    const { decor, formPools, waterways } = data.areas["CH03-A07"];
    const flags = player.state.flags;
    return [...decor.filter((item) => item.kind === "smallNode" && isShown(item, flags)).map(({ turning }) => turning), getPoolState(formPools, null, flags), ...waterways.paths.filter((path) => isShown(path, flags)).map(({ end, strength = "" }) => `${end} ${strength}`.trim())];
  };
  const vaynes = () => area.markers.filter((marker) => marker.label === "维恩" && isShown(marker, player.state.flags)).length;
  const goals = () => player.state.progress.objectiveId;
  const player = createPlayerFrom(((state) => ({ ...state, progress: { ...state.progress, stage: "ch03_second", objectiveId: "CH03-OBJ-BALANCE" } }))(createPlayerBeyond("CH03-A06", { x: 660, y: 240 }, { ...QUIET, ch03_node_two_open: true }, { ...OVER, "CH03-E022": { status: "completed" } }).state));
  assert.deepEqual([seen(player, "basinWater").length, seen(player, "linkSide").length, felt(player)], [1, 1, ["flows", "flows weak"]], "one side steady, the other with no more than its own little water");
  assert.deepEqual(elsewhere(), ["halting", "low", "flows weak"], "nor does it change for the farmland until both are right");
  assert.equal(seen(player, "puddle").length, 0);

  player.interact();
  assert.deepEqual(felt(player), ["flows weak", "flows weak"], "what one gets the other loses");
  player.walk([660, 300], [474, 300], [474, 252]);
  assert.equal(text().action, "连接");
  player.interact();
  assert.equal(player.said.at(-1), "两边的水还没有稳下来。现在接上，只会一起乱。");
  player.walk([570, 260], [570, 236]);
  player.interact();
  assert.deepEqual(player.state.puzzles["puzzle.ch03-balance"], { west: 1, east: 0 }, "put back");
  player.walk([660, 240]);
  player.interact();
  player.interact();
  assert.equal(goals(), "CH03-OBJ-BALANCE");
  assert.deepEqual([seen(player, "puddle").length, seen(player, "basinWater").length], [1, 1], "too much for the one, nothing for the other");
  player.walk([660, 300], [300, 300], [300, 240]);
  assert.equal(text().targetId, valve("WEST"));
  player.interact();
  assert.deepEqual([goals(), player.state.flags.ch03_nodes_balanced, seen(player, "linkSide").length, seen(player, "linkRipples").length], ["CH03-OBJ-LINK", true, 2, 0]);
  assert.deepEqual(elsewhere(), [true, "full", "flows"]);
  player.interact();
  assert.deepEqual(player.state.puzzles["puzzle.ch03-balance"], { west: 2, east: 2 }, "found once, it stays");

  player.walk([300, 300], [480, 300], [480, 456]);
  player.interact();
  assert.equal(player.said.at(-1), "门关着。先让两边的水稳下来，再连接。");
  player.walk([474, 252]);
  player.send(createInteractIntent());
  assert.equal(player.state.events["CH03-E024"].dialogueId, "CH03-PERC-002");
  player.interact();
  assert.deepEqual([goals(), seen(player, "linkRipples").length, felt(player)], ["CH03-OBJ-LEAVE", 1, ["flows", "flows", "flows weak", "flows weak"]]);
  assert.equal(text(), null, "nothing to switch before the water was looked at");
  player.walk([480, 300], [480, 456]);
  player.interact();
  assert.equal(player.said.at(-1), "先看看两边的水。");
  player.walk([480, 300], [410, 260]);
  assert.deepEqual([text().name, vaynes()], ["维恩", 1]);
  player.interact();
  player.send(createInteractIntent());
  assert.equal(player.state.events["CH03-E025"].dialogueId, "CH03-DLG-021", "what he says of the place is not lost");
  player.interact();
  assert.equal(player.state.flags.ch03_link_observed, true);

  player.walk([474, 252]);
  const events = player.state.events;
  for (let round = 0; round < 3; round += 1) {
    assert.equal(text().action, "暂停连接");
    player.interact();
    assert.equal(player.said.at(-1), "连接停下了。两边的水各自流着，都还稳定。");
    const count = player.said.length;
    assert.deepEqual([text().action, seen(player, "linkRipples").length, seen(player, "linkSide").length, felt(player)], ["恢复连接", 0, 2, ["flows", "flows"]]);
    player.interact();
    assert.deepEqual([player.said.length, seen(player, "linkRipples").length], [count, 1]);
  }
  player.interact();
  assert.deepEqual([player.state.events, player.state.flags.ch03_linked, goals()], [events, true, "CH03-OBJ-LEAVE"], "nothing of the story hangs on it");
  // Both places keep their green, and the second node its steady water.
  for (const id of ["CH03-A04", "CH03-A07"]) assert.ok(data.areas[id].decor.some((item) => item.kind === "sprouts" && item.showWhenFlag === "ch03_linked"), id);
  assert.equal(getPoolState(data.areas["CH03-A07"].formPools, null, player.state.flags), "full");
});

test("a save made while the link is paused is read as it was, and plays on", () => {
  const controller = enterChapterThree();
  const player = createPlayerFrom(runToEnd(controller));
  player.walk([480, 300], [474, 252]);
  player.interact();
  assert.equal(player.state.flags.ch03_link_paused, true);
  // As a save holds it: with the step of the demo that belongs to its checkpoint.
  const state = { ...player.state, autopilot: JSON.parse(controller.exportSave().text).state.autopilot };
  const text = saveToText(serializeSave(state, { createdAt: "2026-12-23T00:00:00.000Z", gameVersion: "test" }));
  const { state: read } = readSaveText(text, data);
  assert.deepEqual([read.flags, read.events, read.progress, read.puzzles], [state.flags, state.events, state.progress, state.puzzles]);
  const later = createPlayerFrom(read);
  later.interact();
  assert.equal(later.state.flags.ch03_link_paused, undefined);
});

test("what the link does stands on the screen, and what was said of its pause goes when it runs again", () => {
  const over = runToEnd(enterChapterThree());
  // Once the chapter is over the box of its end says it, as the hint line is not there.
  const last = createPlayerFrom(over);
  last.walk([480, 300], [474, 252]);
  const story = createFakeDocument().createElement("div");
  const overlay = createStoryOverlay(story, data);
  const boxSays = (controlMode = "manual") => {
    overlay.update({ state: last.state, runStatus: "running", controlMode }, "keyboard");
    // The button of the next chapter stands below them (0203).
    return story.children.map(({ textContent }) => textContent).filter((text) => text && text !== "继续第四章");
  };
  const goal = "第三章完成。下一章方向：前往中央核心。";
  assert.deepEqual(boxSays(), [goal, "E 暂停连接：连接石"]);
  last.interact();
  assert.deepEqual([last.state.flags.ch03_link_paused, boxSays()], [true, [goal, "E 恢复连接：连接石"]]);
  assert.deepEqual(boxSays("autopilot"), [goal]);
  last.walk([480, 400]);
  assert.deepEqual(boxSays(), [goal]);
  const end = { ...over, progress: { ...over.progress, stage: "ch03_second", objectiveId: "CH03-OBJ-DOOR" } };
  const player = createPlayerFrom(end);
  player.walk([480, 300], [474, 252]);
  const line = createFakeDocument().createElement("div");
  const hints = createControlHints(line, data);
  const says = () => {
    hints.update({ state: player.state, runStatus: "running", controlMode: "manual" }, "touch");
    return line.textContent.split("　")[0];
  };
  const box = createFakeDocument().createElement("div");
  const banner = createNoticeBanner(box, data.text);
  const notices = createPlayerNotices(data);
  const press = () => {
    notices.showStep(player.send(createInteractIntent()), () => false);
    banner.show(notices.get());
  };
  const layer = createFakeDocument().createElement("div");
  createTouchControls(layer, createFakeDocument().createElement("div"), { press() {}, startStick() {}, endStick() {}, moveStick() {} }, data).update({ state: player.state, runStatus: "running", controlMode: "manual" }, true);
  assert.ok(findButton(layer, "暂停连接"), "the same on the button of a touch screen");
  assert.equal(says(), "暂停连接：连接石");
  press();
  assert.deepEqual([says(), box.hidden, box.textContent], ["恢复连接：连接石", false, "连接停下了。两边的水各自流着，都还稳定。"]);
  press();
  assert.deepEqual([says(), box.hidden], ["暂停连接：连接石", true]);
  press();
  assert.equal(box.hidden, false, "and again");
  banner.dispose();
  assert.equal(getOpenHint({ ...end, events: {}, flags: { ...end.flags, ch03_node_two_open: false }, player: { ...end.player, x: 300, y: 240 } }, data), null, "no hints while one side can have no water");
});

test("the end: the founder after the water, the door after the founder, then the result, which stays behind when the player walks back", () => {
  const ready = createPlayerBeyond("CH03-A06", { x: 480, y: 300 }, { ...QUIET, ch03_node_two_open: true, ch03_nodes_balanced: true, ch03_linked: true }, { ...OVER, ...Object.fromEntries(["CH03-E022", "CH03-E023", "CH03-E024"].map((id) => [id, { status: "completed" }])) }).state;
  const player = createPlayerFrom({ ...ready, puzzles: { ...ready.puzzles, "puzzle.ch03-balance": { west: 2, east: 2 } }, progress: { ...ready.progress, stage: "ch03_second", objectiveId: "CH03-OBJ-LEAVE" } });
  player.walk([810, 380]);
  player.interact();
  assert.equal(player.said.at(-1), "先看看两边的水。");
  player.walk([480, 300], [410, 260]);
  player.interact();
  player.walk([480, 300], [480, 450]);
  player.interact();
  assert.equal(player.said.at(-1), "先和瑟恩谈谈。");
  player.walk([480, 520]);
  assert.ok(player.state.player.y < 470, "the door is shut");
  player.walk([480, 400], [810, 380]);
  player.interact();
  assert.deepEqual([player.state.flags.ch03_thern_left, player.state.progress.objectiveId, getInteractionPrompt(player.state, data)], [true, "CH03-OBJ-DOOR", null], "nothing more to say");
  assert.equal(isShown(data.areas["CH03-A06"].markers.find(({ id }) => id === "CH03-A06-THERON"), player.state.flags), false, "he is gone");
  player.walk([480, 450]);
  player.interact();
  assert.equal(player.state.progress.quests["CH03-Q004"], "completed");
  player.walk([480, 500]);
  assert.deepEqual([player.state.progress.checkpointId, player.state.progress.stage], ["CH03-CP09", "ch03_second"]);
  player.walk([480, 520]);
  assert.deepEqual([player.state.progress.stage, isResultStage(player.state, data), getNextChapter(player.state, data)], ["ch03_complete", true, "CH04"]);
  player.walk([480, 300], [950, 300]);
  assert.deepEqual([player.state.progress.areaId, isResultStage(player.state, data)], ["CH03-A07", false]);
});

test("the commission: asked at the node, three knocks, a small gate, thanks and reward once; it changes the old place for water", () => {
  const stable = ["ch03_edge_fight_done", "ch03_drawer_talked", "ch03_wheel_turning", "ch03_map_seen", "ch03_intake_seen", "ch03_keeper_talked", "ch03_stones_cleared", "ch03_silt_cleared", "ch03_node_one_stable", "ch03_edge_eased"];
  const player = createPlayer((state) => ({
    ...standIn("CH03-A03", { x: 354, y: 312 }, { stage: "ch03_settlement", objectiveId: "CH03-OBJ-THERN" })(state),
    flags: { ...state.flags, ...Object.fromEntries(stable.map((id) => [id, true])) },
    events: { ...state.events, "CH03-E006": { status: "completed" }, "CH03-E010": { status: "completed" } },
  }));
  const quest = () => player.state.progress.quests["CH03-Q005"];
  const shown = (area, kind) => data.areas[area].decor.some((item) => item.kind === kind && item.showWhenFlag === "ch03_pipe_open" && isShown(item, player.state.flags));
  const someone = () => isShown(data.areas["CH03-A03"].markers.find(({ id }) => id === "CH03-A03-FETCHER"), player.state.flags);
  const toStation = [[354, 420], [8, 420], [852, 438], [852, 352]];
  const toIntake = [[852, 438], [950, 438], [354, 420], [354, 312]];
  const toKeeper = [[354, 420], [950, 420], [470, 300], [470, 246]];
  player.interact();
  assert.equal(player.said.at(-1), "管子很旧，管口是干的。");
  player.walk(...toStation);
  player.interact();
  assert.equal(player.said.at(-1), "不知道水会流到哪里，先别动。");
  player.walk(...toIntake, ...toKeeper);
  assert.equal(player.state.progress.areaId, "CH03-A04");
  player.interact(false);
  assert.equal(quest(), undefined, "one can say no");
  player.interact();
  assert.equal(quest(), "active");
  player.send(createInteractIntent());
  assert.equal(player.state.events["CH03-E028"].dialogueId, "CH03-DLG-012");
  player.interact();
  player.walk([470, 300], [8, 300], ...toStation);
  player.interact();
  assert.equal(player.said.at(-1), "不知道水会流到哪里，先别动。", "the knocks come first");
  player.walk(...toIntake);
  assert.equal(player.state.progress.areaId, "CH03-A03");
  player.interact();
  assert.equal(player.state.flags.ch03_pipe_knocked, true);
  assert.deepEqual([shown("CH03-A03", "water"), someone()], [false, false]);
  player.walk(...toStation);
  assert.equal(player.state.progress.areaId, "CH03-A02");
  player.interact();
  assert.deepEqual([shown("CH03-A02", "water"), shown("CH03-A03", "water"), someone()], [true, true, true]);
  player.walk(...toIntake);
  assert.equal(getInteractionPrompt(player.state, data), null, "nothing left to knock for");
  player.walk(...toKeeper);
  const { build: { exp }, items } = player.state.player;
  player.interact();
  assert.equal(quest(), "completed");
  assert.deepEqual([player.state.player.build.exp - exp, player.state.player.items["item.coin"] - (items["item.coin"] ?? 0)], [5, 5]);
  const after = player.state.player;
  player.send(createInteractIntent());
  assert.equal(player.state.events["CH03-E031"].dialogueId, "CH03-DLG-014");
  player.interact();
  assert.deepEqual([player.state.player.build, player.state.player.items], [after.build, after.items]);
  assert.equal(player.state.progress.objectiveId, "CH03-OBJ-THERN", "the story waits where it was");
});

test("the commission left unfinished: asked first at the door, and over afterwards, as in chapter 2", () => {
  const over = runToEnd(enterChapterThree());
  const player = createPlayerFrom({ ...over, player: { ...over.player, x: 480, y: 470 }, flags: { ...over.flags, ch03_commission_taken: true }, events: { ...over.events, "CH03-E028": { status: "completed" } },
    progress: { ...over.progress, stage: "ch03_second", objectiveId: "CH03-OBJ-DOOR", quests: { ...over.progress.quests, "CH03-Q005": "active" } } });
  assert.equal(getOpenCommissions(player.state, data).length, 1);
  player.walk([480, 516]);
  assert.equal(player.state.progress.stage, "ch03_second", "asked first");
  player.send(createLeaveIntent());
  assert.equal(player.state.progress.stage, "ch03_complete");
  assert.equal(getOpenCommissions(player.state, data).length, 0);
  // What it asked for can still be done, and brings nothing more.
  const at = (areaId, x, y) => createPlayerFrom({ ...player.state, player: { ...player.state.player, x, y }, progress: { ...player.state.progress, areaId } });
  assert.equal(getInteractionPrompt(at("CH03-A04", 470, 246).state, data), null, "nobody waits for it");
  const intake = at("CH03-A03", 354, 312);
  intake.interact();
  assert.deepEqual([intake.state.flags.ch03_pipe_knocked, intake.state.player.items, intake.state.player.build], [true, player.state.player.items, player.state.player.build]);
});

test("the whole game by its demos: the experience the design counts on after chapters 2 and 3; an unfinished commission ends with the chapter", () => {
  const gained = (autopilotRoute) => {
    const controller = newController({ autopilotRoute });
    controller.start();
    runToEnd(controller);
    return [2, 3].map(() => {
      controller.goToNextChapter();
      controller.advance(STEP_MS);
      const { exp, level } = runToEnd(controller).player.build;
      return [exp, level];
    });
  };
  assert.deepEqual(gained("main"), [[70, 4], [105, 5]]);
  // The demo takes no commissions: 10 of chapter 2 and 5 of this one are missing to 110 and 150.
  assert.deepEqual(gained("full"), [[100, 5], [135, 6]]);
  for (const [stage, count] of [["ch03_second", 1], ["ch03_complete", 0]]) assert.equal(getOpenCommissions({ progress: { stage, quests: { "CH03-Q005": "active" } }, events: {} }, data).length, count, stage);
});

test("the check: a switch, what its places do and say, and an event that comes on a later visit", () => {
  const problems = (change) => {
    try {
      validateGameData(withChanges(change));
      return "";
    } catch (error) {
      return `${error.message} ${JSON.stringify(error.context)}`;
    }
  };
  assert.match(problems((copy) => { delete copy.puzzles["puzzle.ch03-link"].isSwitch; }), /puzzle.ch03-link: has no hints/);
  assert.match(problems((copy) => { copy.puzzles["puzzle.ch03-balance"].isSwitch = true; }), /isSwitch is only for/);
  assert.match(problems((copy) => { copy.interactables["CH03-A06-LINK-SWITCH"].actions.pop(); }), /one action for each position/);
  assert.match(problems((copy) => { copy.interactables["CH03-A06-LINK-SWITCH"].says = { 2: "x" }; }), /says needs a text/);
  assert.match(problems((copy) => { delete copy.events["CH03-E024"].laterStage; }), /event CH03-E024: cannot set an objective/);
  assert.match(problems((copy) => { copy.events["CH03-E020"].laterStage = "ch03_second"; }), /event CH03-E020: nothing it needs is done/);
});

test("the gate among the fields is shut from the settlement's side until it was opened from the other", () => {
  const player = createPlayerAtSettlement({ ch03_node_one_stable: true, ch03_thern_argued: true });
  player.walk([870, 306], [954, 300]);
  assert.equal(player.state.progress.areaId, "CH03-A04");
  assert.ok(player.state.player.x < 930);
});

test("the pipe is heard as one knocks, once, and not when one looks again", () => {
  const player = createPlayerAtEdge({ ch03_commission_taken: true }, { x: 354, y: 312 });
  const knocks = (events) => findSounds(events, data.soundCues).filter((id) => id === "sound.pipe-knock").length;
  assert.equal(knocks(player.send(createInteractIntent())), 1);
  assert.equal(player.state.events["CH03-E029"].status, "in_progress", "while its text is read");
  assert.equal(knocks(player.send(createAdvanceDialogueIntent())), 0);
  assert.equal(player.state.flags.ch03_pipe_knocked, true);
  assert.equal(knocks(player.send(createInteractIntent())), 0);
});
