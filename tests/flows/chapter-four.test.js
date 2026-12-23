// 0203: from the end of chapter 3 into chapter 4, and chapter 4's demo from there.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { STEP_MS } from "../../game/rules/constants.js";
import { validateGameData } from "../../game/rules/data-check.js";
import { getOpenCommissions } from "../../game/rules/commissions.js";
import { getActiveDialogue, getInteractionPrompt, getNextChapter } from "../../game/rules/queries.js";
import { createInteractIntent } from "../../game/rules/intents.js";
import { planAutopilot } from "../../game/input/autopilot.js";
import { getPlayerStats } from "../../game/rules/player-stats.js";
import { withPuzzleFlags } from "../../game/rules/puzzles.js";
import { stepGame } from "../../game/rules/step.js";
import { getShopInReach } from "../../game/rules/shops.js";
import { createRecordingLogger, withChanges } from "../fixtures/game-data.js";
import { createPlayerFrom, data, enterNextChapter, newController, runToEnd, standIn, storyLog } from "../fixtures/playthrough.js";

/** Every save of chapter 3's demo, written by the version before chapter 4. */
const OLD_SAVES = JSON.parse(readFileSync(new URL("../fixtures/saves/v4-ch03-0.1.80.json", import.meta.url), "utf8")).map((save) => JSON.stringify(save));
const enterChapterFour = (logger = createRecordingLogger()) => enterNextChapter(OLD_SAVES.at(-1), { logger });
const createPlayer = (change = (state) => state) => createPlayerFrom(change(enterChapterFour().getSnapshot().state));
const withFlags = (state, ...flags) => ({ ...state, flags: { ...state.flags, ...Object.fromEntries(flags.map((flag) => [flag, true])) } });

test("chapter 3 ends as before from each of its old saves; going on keeps what the player has and saves at once", () => {
  for (const old of OLD_SAVES) {
    const controller = newController();
    assert.equal(controller.importSave(old).ok, true);
    controller.resume();
    const end = runToEnd(controller);
    assert.equal(end.progress.stage, "ch03_complete", "never on its own");
    assert.equal(getNextChapter(end, data), "CH04");
    assert.equal(controller.goToNextChapter(), true);
    controller.advance(STEP_MS);
    const { state, save } = controller.getSnapshot();
    assert.deepEqual([state.progress.chapterId, state.progress.areaId, state.progress.stage, state.progress.objectiveId, save.checkpointId], ["CH04", "CH04-A01", "ch04_outskirts", "CH04-OBJ-OUTSKIRTS", "CH04-CP01"]);
    assert.equal(state.progress.quests["CH04-Q001"], "active");
    for (const key of ["build", "items"]) assert.deepEqual(state.player[key], end.player[key], key);
    assert.equal(newController().importSave(controller.exportSave().text).ok, true);
  }
});

test("a commission of chapter 3 that was not finished is over in chapter 4", () => {
  const open = (stage) => getOpenCommissions({ progress: { stage, quests: { "CH03-Q005": "active" } }, events: {} }, data).length;
  assert.deepEqual([open("ch03_second"), open("ch03_complete"), open("ch04_outskirts")], [1, 0, 0]);
});

const ORDER = [
  "quest.started:CH04-Q001",
  "area.entered:CH04-A01",
  "event.completed:CH04-E001",
  "encounter.completed:CH04-E002",
  "event.completed:CH04-E002",
  "event.completed:CH04-E003",
  "area.entered:CH04-A02",
  "event.completed:CH04-E004",
  "area.entered:CH04-A03",
  "encounter.completed:CH04-E005",
  "event.completed:CH04-E005",
  "event.completed:CH04-E006",
  "event.completed:CH04-E007",
  "quest.completed:CH04-Q001",
  "area.entered:CH04-A04",
  "event.completed:CH04-E008",
  "quest.started:CH04-Q002",
  "area.entered:CH04-A05",
  "encounter.completed:CH04-E009",
  "event.completed:CH04-E009",
  "quest.completed:CH04-Q002",
  "area.entered:CH04-A04",
  "event.completed:CH04-E010",
  "quest.started:CH04-Q003",
  "event.completed:CH04-E011",
  "event.completed:CH04-E012",
  "quest.completed:CH04-Q003",
  "area.entered:CH04-A06",
  "event.completed:CH04-E013",
  "quest.started:CH04-Q004",
  "event.completed:CH04-E015",
  "event.completed:CH04-E014",
  "event.completed:CH04-E016",
  "area.entered:CH04-A07",
  "event.completed:CH04-E017",
  "quest.completed:CH04-Q004",
];
const LAST = { areaId: "CH04-A07", stage: "ch04_complete", objectiveId: "CH04-OBJ-END-LINK", checkpoints: ["CH04-CP01", "CH04-CP02", "CH04-CP03", "CH04-CP04", "CH04-CP05", "CH04-CP05", "CH04-CP06", "CH04-CP07", "CH04-CP08"] };

test("the demo goes through chapter 4 to the end of the story, and every save on its way plays on to the same end", () => {
  const logger = createRecordingLogger();
  const controller = enterChapterFour(logger);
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

test("the outskirts by hand: the wall waits for the fight, the way on for both, and each says what comes first", () => {
  const player = createPlayer();
  player.walk([250, 172]);
  player.interact();
  assert.deepEqual([player.said, player.state.flags.ch04_wall_seen], [["敌人还在附近，先别分心。"], undefined]);
  player.walk([0, 300]);
  assert.equal(player.state.progress.areaId, "CH04-A01", "no way back to chapter 3");
  // Along both walls the fight starts too.
  for (const y of [140, 470]) {
    const other = createPlayer((state) => ({ ...state, player: { ...state.player, x: 350, y } }));
    other.walk([400, y]);
    assert.equal(other.state.world.encounter?.id, "CH04-ENC-OUTSKIRTS", `along y ${y}`);
  }
  const during = createPlayer((state) => ({ ...state, player: { ...state.player, x: 860, y: 300, hp: 99 } }));
  during.walk([940, 300]);
  assert.ok(during.state.player.x < 910);
  assert.deepEqual(during.said, ["一个要冲，一个要扑。先看清楚往哪边躲。", "路还被挡着。"]);
  const after = createPlayer((state) => ({ ...withFlags(state, "ch04_outskirts_fight_done"), events: { ...state.events, "CH04-E002": { status: "completed" } }, player: { ...state.player, x: 860, y: 300 } }));
  after.walk([940, 300]);
  assert.ok(after.state.player.x < 910);
  after.walk([300, 300], [250, 172]);
  after.interact();
  assert.deepEqual([after.state.flags.ch04_wall_seen, after.state.progress.objectiveId], [true, "CH04-OBJ-CAMP"]);
  after.walk([300, 300], [946, 300]);
  assert.deepEqual([after.said, after.state.progress.areaId, after.state.progress.stage], [["先和维恩看看石壁。"], "CH04-A02", "ch04_camp"]);
});

test("the camp in every order: only those who wait open the way on, and everybody else can be asked before or after", () => {
  const AT = { WAITING: [516, 280], REPAIRER: [680, 280], MERCHANT: [330, 366], LETTER: [396, 382] };
  const TALKS = { WAITING: "CH04-DLG-002", REPAIRER: "CH04-DLG-019", MERCHANT: "CH04-DLG-018", LETTER: "CH04-DLG-017" };
  const orders = (names) => (names.length === 0 ? [[]] : names.flatMap((name) => orders(names.filter((other) => other !== name)).map((rest) => [name, ...rest])));
  for (const order of orders(Object.keys(AT))) {
    const player = createPlayer((state) => standIn("CH04-A02", { x: 50, y: 300 }, { stage: "ch04_camp", objectiveId: "CH04-OBJ-CAMP" })({ ...withFlags(state, "ch04_outskirts_fight_done", "ch04_wall_seen"), events: { ...state.events, "CH04-E002": { status: "completed" } } }));
    for (const name of order) {
      const wasOpen = player.state.flags.ch04_waiting_talked === true;
      player.walk([500, 300], [890, 300]);
      assert.equal(player.said.includes("先和等水的人谈谈。"), !wasOpen, order.join());
      player.said.length = 0;
      player.walk([500, 300], AT[name]);
      player.send(createInteractIntent());
      assert.equal(getActiveDialogue(player.state, data)?.dialogueId ?? Object.values(player.state.events).find(({ status }) => status === "in_progress")?.dialogueId, TALKS[name]);
      player.interact();
    }
    assert.deepEqual([player.state.flags.ch04_waiting_talked, player.state.progress.objectiveId], [true, "CH04-OBJ-UPKEEP"]);
    player.walk([330, 366]);
    assert.equal(getShopInReach({ story: player.state, world: player.state.world, player: player.state.player }, data)?.id, "shop.quarter");
    // Back to the wall and here again: nothing is lost or asked twice.
    player.walk([10, 300]);
    assert.deepEqual([player.state.progress.areaId, player.state.progress.stage, player.state.world.encounter ?? null], ["CH04-A01", "ch04_camp", null]);
    player.walk([800, 300], [500, 300], [946, 300]);
    player.walk([500, 300], [946, 300]);
    assert.deepEqual([player.state.progress.areaId, player.state.progress.stage], ["CH04-A03", "ch04_upkeep"]);
    player.walk([10, 300]);
    assert.deepEqual([player.state.progress.areaId, player.state.progress.objectiveId], ["CH04-A02", "CH04-OBJ-UPKEEP"]);
  }
});

/** In the works, with these flags and what has set them. */
const atWorks = (flags, position = { x: 50, y: 300 }, more = {}) => createPlayer((state) => standIn("CH04-A03", position, { stage: "ch04_upkeep", objectiveId: "CH04-OBJ-UPKEEP" })({
  ...withFlags(state, "ch04_outskirts_fight_done", "ch04_wall_seen", "ch04_waiting_talked", ...flags),
  events: { ...state.events, ...Object.fromEntries(["CH04-E002", "CH04-E003", "CH04-E004", ...(flags.length ? ["CH04-E005"] : [])].map((id) => [id, { status: "completed" }])) },
  ...more,
}));
const FOUGHT = ["ch04_upkeep_fight_done"];
const TOO_SOON = "敌人还在附近，现在动手太危险。";
/** Where to stand, by a way that does not touch the hall of the fight. */
const STAND = { PRESSURE: [574, 108], BYPASS: [676, 172], GATE: [632, 196], RESET: [510, 150], BENCH: [346, 126], SOUND: [870, 190], LOCK: [872, 218] };

test("the works before the fight: nothing can be touched from the north side, nobody gets round to the door", () => {
  const player = atWorks([]);
  player.walk([50, 214], [220, 214], [220, 150], [346, 150]);
  for (const name of ["BENCH", "RESET", "PRESSURE", "GATE", "BYPASS", "SOUND", "LOCK"]) {
    player.said.length = 0;
    player.walk([STAND[name][0], 200], STAND[name]);
    player.send(createInteractIntent());
    assert.deepEqual(player.said, [TOO_SOON], name);
    player.walk([STAND[name][0], 200]);
  }
  assert.deepEqual([player.state.puzzles["puzzle.ch04-upkeep"], player.state.world.encounter ?? null], [undefined, null]);
  player.walk([866, 222], [890, 246], [890, 300], [930, 300]);
  assert.ok(player.state.player.x < 910);
  assert.ok(player.said.includes("门锁着。先打开安全锁。"));
  for (const y of [250, 300, 470]) {
    const other = atWorks([], { x: 60, y });
    other.walk([140, y]);
    assert.equal(other.state.world.encounter?.id, "CH04-ENC-UPKEEP");
    assert.deepEqual(other.said, ["三个一起来了。每次只会有一个出手。"]);
  }
});

test("the works, all 36 ways: water where the design's numbers say, and only one that is enough for all three", () => {
  const solved = [];
  for (const pressure of [0, 1, 2]) for (const bypass of [0, 1, 2, 3]) for (const gate of [0, 1, 2]) {
    const incoming = [3, 6, 9][pressure];
    const buffer = bypass === 0 ? 2 : 0;
    const left = incoming - buffer;
    const [west, east] = [[1, left - 1], [left / 2, left / 2], [left - 1, 1]][gate];
    const on = withPuzzleFlags({}, { "puzzle.ch04-upkeep": { pressure, bypass, gate } }, data, "CH04");
    const level = (side) => ["low", "right", "over"].filter((name) => on[`ch04_upkeep_${side}_${name}`]);
    const name = (shares) => [shares < 2 ? "low" : shares > 2 ? "over" : "right"];
    const where = JSON.stringify({ pressure, bypass, gate });
    assert.deepEqual([level("west"), level("east")], [name(west), name(east)], where);
    assert.deepEqual([on.ch04_upkeep_buffer_fed === true, on.ch04_upkeep_spill === true, on.ch04_upkeep_stone_wet === true], [buffer > 0, left > 4, bypass === 0 || bypass === 3], where);
    assert.deepEqual([0, 1, 2].filter((at) => on[`ch04_upkeep_main_${at}`]), [pressure], where);
    if (on.ch04_upkeep_solved) solved.push([pressure, bypass, gate]);
    assert.equal(on.ch04_upkeep_solved === true, west === 2 && east === 2 && buffer > 0, where);
  }
  assert.deepEqual(solved, [[1, 0, 1]]);
});

test("the works by hand: wrong turns, back to the start, solved in another order, then the lock and the door", () => {
  const player = atWorks(FOUGHT);
  const use = (name, times = 1) => {
    player.walk([STAND[name][0], 226], STAND[name]);
    for (let i = 0; i < times; i += 1) player.interact();
    player.walk([STAND[name][0], 226]);
  };
  const places = () => player.state.puzzles["puzzle.ch04-upkeep"];
  player.walk([500, 300]);
  use("LOCK");
  assert.deepEqual(player.said, ["水还在乱冲，锁打不开。"]);
  use("PRESSURE", 2);
  assert.equal(places().pressure, 0, "one step down at a time");
  use("PRESSURE");
  assert.equal(places().pressure, 2, "and back to the top");
  use("BYPASS", 3);
  use("RESET");
  assert.deepEqual(places(), { pressure: 2, bypass: 2, gate: 2 });
  use("GATE");
  use("BYPASS", 2);
  assert.equal(player.state.flags.ch04_outer_steady, undefined);
  player.said.length = 0;
  use("PRESSURE");
  assert.deepEqual([player.state.flags.ch04_outer_steady, player.state.progress.objectiveId, player.said], [true, "CH04-OBJ-LOCK", ["主渠的水不再溢出来。两条支渠都有了水，一样高，没有停过。"]]);
  for (const name of ["PRESSURE", "BYPASS", "GATE", "RESET"]) use(name);
  assert.deepEqual(places(), { pressure: 1, bypass: 0, gate: 1 }, "found once, it stays");
  player.said.length = 0;
  player.walk([866, 226], [890, 246], [890, 300], [930, 300]);
  assert.deepEqual([player.said, player.state.player.x < 910], [["门锁着。先打开安全锁。"], true]);
  player.walk([866, 300]);
  use("LOCK");
  assert.deepEqual([player.state.flags.ch04_safety_lock_open, player.state.progress.objectiveId, player.state.progress.quests["CH04-Q001"]], [true, "CH04-OBJ-CONSOLE", "completed"]);
  player.said.length = 0;
  player.walk([866, 300], [946, 300]);
  assert.deepEqual([player.said, player.state.progress.areaId, player.state.progress.stage], [[], "CH04-A04", "ch04_console"]);
  player.walk([10, 300]);
  // The camp has its water, and both who live there say so.
  player.walk([500, 300], [10, 300]);
  assert.equal(player.state.progress.areaId, "CH04-A02");
  for (const [at, dialogueId] of [[[680, 280], "CH04-DLG-020"], [[516, 280], "CH04-DLG-022"]]) {
    player.walk([at[0], 300], at);
    player.send(createInteractIntent());
    assert.equal(Object.values(player.state.events).find(({ status }) => status === "in_progress")?.dialogueId, dialogueId);
    player.interact();
  }
});

test("the room behind the wall and the bench: each gives its own once, and the coat can be worn", () => {
  const player = atWorks(FOUGHT, { x: 700, y: 226 });
  const had = player.state.player.items;
  player.walk([870, 226], [870, 120]);
  assert.ok(player.state.player.y > 160, "the wall is closed");
  player.interact();
  assert.equal(player.state.flags.ch04_side_room_found, true);
  player.walk([870, 128]);
  for (const dialogueId of ["CH04-CLUE-010", "CH04-CLUE-011"]) {
    player.send(createInteractIntent());
    assert.equal(player.state.events["CH04-E024"].dialogueId, dialogueId);
    player.interact();
  }
  player.walk([870, 226], [346, 226], STAND.BENCH);
  player.interact();
  player.interact();
  const gained = Object.fromEntries(Object.entries(player.state.player.items).filter(([id, count]) => count !== (had[id] ?? 0)).map(([id, count]) => [id, count - (had[id] ?? 0)]));
  assert.deepEqual(gained, { "equipment.water-warden-coat": 1, "item.herb-pouch": 1 });
  const { maxHp } = getPlayerStats({ ...player.state.player, build: { ...player.state.player.build, equipment: {} } }, data);
  assert.equal(getPlayerStats({ ...player.state.player, build: { ...player.state.player.build, equipment: { body: "equipment.water-warden-coat" } } }, data).maxHp, maxHp + 2);
});

test("the name on the wall, from the asking to the thanks; nothing of it is there before its time", () => {
  const player = atWorks(FOUGHT);
  const wasAt = player.state.progress.objectiveId;
  const { exp } = player.state.player.build;
  const coins = player.state.player.items["item.coin"] ?? 0;
  const prompt = () => getInteractionPrompt(player.state, data)?.targetId ?? null;
  player.walk([346, 226], [410, 126]);
  assert.notEqual(prompt(), "CH04-A03-CHISEL", "nobody has asked for it");
  player.walk([346, 226], [50, 300], [10, 300]);
  player.walk([446, 300], [446, 280]);
  player.interact(false);
  assert.equal(getOpenCommissions(player.state, data).length, 0, "one may say no");
  player.interact();
  assert.equal(getOpenCommissions(player.state, data).length, 1);
  player.send(createInteractIntent());
  assert.equal(player.state.events["CH04-E018"].dialogueId, "CH04-DLG-014");
  player.interact();
  player.walk([500, 300], [10, 300], [300, 300], [162, 176]);
  assert.equal(prompt(), null, "no chisel yet");
  player.walk([300, 300], [946, 300]);
  player.walk([446, 300], [946, 300]);
  player.walk([346, 226], [410, 126]);
  player.interact();
  assert.equal(player.state.flags.ch04_chisel_taken, true);
  player.walk([346, 226], [50, 300], [10, 300]);
  player.walk([446, 300], [10, 300]);
  player.walk([300, 300], [162, 176]);
  player.interact();
  assert.equal(player.state.flags.ch04_name_carved, true);
  assert.equal(prompt(), null);
  player.walk([300, 300], [946, 300]);
  player.walk([446, 300], [446, 280]);
  player.interact();
  assert.deepEqual([player.state.player.build.exp - exp, (player.state.player.items["item.coin"] ?? 0) - coins, player.state.progress.quests["CH04-Q005"], player.state.progress.objectiveId], [5, 5, "completed", wasAt]);
  player.send(createInteractIntent());
  assert.equal(player.state.events["CH04-E021"].dialogueId, "CH04-DLG-016");
  player.interact();
  assert.equal(player.state.player.build.exp - exp, 5, "only once");
  const { showWhenFlag } = data.areas["CH04-A01"].markers.find(({ id }) => id === "CH04-A01-READER");
  assert.equal(showWhenFlag, "ch04_commission_thanked", "then somebody stands before the wall");
});

test("the fight in the works is won by the demo without a scratch, also at level 1 with nothing gained", () => {
  for (const change of [(state) => state, (state) => ({ ...state, player: { ...state.player, build: { ...state.player.build, exp: 0, level: 1, skills: {}, equipment: {} } } })]) {
    const player = atWorks([]);
    const start = change(player.state);
    let state = { ...start, player: { ...start.player, hp: 3 }, autopilot: { ...start.autopilot, planId: "CH04-A03-PLAN", stepIndex: 1, waypointIndex: 0, stallSteps: 0 } };
    let left = null;
    for (let i = 0; i < 6000 && !state.flags.ch04_upkeep_fight_done; i += 1) {
      const { intents, autopilot } = planAutopilot(state, data);
      const result = stepGame(state, { intents, autopilot }, data);
      left = result.events.find(({ type }) => type === "encounter.completed")?.context.playerHp ?? left;
      ({ state } = result);
    }
    assert.deepEqual([state.flags.ch04_upkeep_fight_done, left], [true, getPlayerStats(start.player, data).maxHp]);
  }
});

test("the check finds what comes before a closed way without its flag or its words", () => {
  const check = (first) => validateGameData(withChanges((copy) => { copy.areas["CH04-A01"].closedWays[0].first = first; }));
  const found = (first) => { try { return (check(first) ?? []).join("\n"); } catch (error) { return `${error.message} ${JSON.stringify(error.context ?? {})}`; } };
  assert.match(found([{ flag: "ch04_none", text: "x" }]), /flag ch04_none is missing/);
  assert.match(found([{ flag: "ch04_outskirts_fight_done", text: " " }]), /has no text/);
  assert.match(found([{ flag: "ch04_wall_seen", text: "x" }]), /ch04_wall_seen is missing, or the way's own/);
});
